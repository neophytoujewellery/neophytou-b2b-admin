import { pool } from "./db";

// Keep in sync with backend/scripts/send-greeting.js
const AUDIENCES: Record<string, string> = {
  selected: `send_selected = true AND email_valid = 'valid'`,
  partners: `application_status = 'approved' AND email_valid IS DISTINCT FROM 'invalid'`,
  contacted: `emails_sent > 0 AND email_valid = 'valid'`,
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
