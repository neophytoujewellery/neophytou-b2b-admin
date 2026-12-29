import { pool } from "./db";

// Keep in sync with backend/scripts/send-greeting.js
const AUDIENCES: Record<string, string> = {
  selected: `send_selected = true AND email_valid = 'valid'`,
  partners: `application_status = 'approved' AND email_valid IS DISTINCT FROM 'invalid'`,
  contacted: `emails_sent > 0 AND email_valid = 'valid'`,
  all: `(email_valid = 'valid' OR (application_status = 'approved' AND email_valid IS DISTINCT FROM 'invalid'))`,
};

/** For each audience: how many addresses can still get this occasion's greeting. */
export async function greetingCounts(occasion: string) {
  await pool.query(`CREATE TABLE IF NOT EXISTS greeting_log (
    greeting TEXT NOT NULL, email TEXT NOT NULL, sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (greeting, email))`);
  const waiting: Record<string, number> = {};
  for (const [key, where] of Object.entries(AUDIENCES)) {
    const { rows } = await pool.query(
      `SELECT count(*)::int AS n FROM (
         SELECT DISTINCT lower(trim(email)) AS email FROM leads WHERE ${where} AND email IS NOT NULL) x
       WHERE NOT EXISTS (SELECT 1 FROM leads l WHERE lower(trim(l.email)) = x.email
                         AND (l.do_not_contact = true OR l.unsubscribed = true OR l.bounced = true))
         AND NOT EXISTS (SELECT 1 FROM suppression s WHERE lower(s.email) = x.email)
         AND NOT EXISTS (SELECT 1 FROM greeting_log g WHERE g.greeting = $1 AND g.email = x.email)`,
      [occasion]
    );
    waiting[key] = rows[0].n;
  }
  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM greeting_log WHERE greeting = $1`, [occasion]);
  return { waiting, sent: rows[0].n as number };
}

/** Splits typed addresses into those that can get this greeting and those that are skipped. */
export async function checkTyped(occasion: string, emails: string[]) {
  const { rows } = await pool.query(
    `SELECT t.email,
       EXISTS (SELECT 1 FROM suppression s WHERE lower(s.email) = t.email)
         OR EXISTS (SELECT 1 FROM leads l WHERE lower(trim(l.email)) = t.email
                    AND (l.do_not_contact = true OR l.unsubscribed = true OR l.bounced = true)) AS blocked,
       EXISTS (SELECT 1 FROM greeting_log g WHERE g.greeting = $1 AND g.email = t.email) AS already
     FROM unnest($2::text[]) WITH ORDINALITY AS t(email, n) ORDER BY n`,
    [occasion, emails]
  );
  const pick = (f: (r: { blocked: boolean; already: boolean }) => boolean) => rows.filter(f).map((r) => r.email as string);
  return { ok: pick((r) => !r.blocked && !r.already), blocked: pick((r) => r.blocked), already: pick((r) => !r.blocked && r.already) };
}
