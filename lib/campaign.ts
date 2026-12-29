import { pool } from "./db";

/** A chosen shop that may still get its first email. Mirrors backend/src/lib/eligibility.js */
export const SENDABLE = `send_selected = true AND email IS NOT NULL AND email_valid = 'valid'
  AND do_not_contact IS NOT TRUE
  AND COALESCE(campaign_status, 'not_contacted') = 'not_contacted' AND COALESCE(emails_sent, 0) = 0
  AND lower(trim(email)) NOT IN (SELECT email FROM suppression)
  AND lower(trim(email)) NOT IN (SELECT lower(trim(email)) FROM leads WHERE emails_sent > 0 AND email IS NOT NULL)`;

/** Shops due a reminder. Mirrors backend/scripts/send-followup.js */
export async function followupsDue() {
  const { rows: s } = await pool.query(`SELECT key, value FROM settings WHERE key IN ('followup_max', 'followup_days')`);
  const get = (key: string, fallback: number) => parseInt(s.find((r) => r.key === key)?.value, 10) || fallback;
  const max = get("followup_max", 2);
  const days = get("followup_days", 7);
  const { rows } = await pool.query(
    `SELECT count(*)::int AS n FROM leads
     WHERE campaign_status = 'sent' AND email IS NOT NULL
       AND replied IS NOT TRUE AND do_not_contact IS NOT TRUE AND unsubscribed IS NOT TRUE AND bounced IS NOT TRUE
       AND COALESCE(followups_sent, 0) < $1
       AND COALESCE(last_followup_at, last_email_at) <= now() - ($2 * interval '1 day')
       AND lower(email) NOT IN (SELECT email FROM suppression)`,
    [max, days]
  );
  return { due: rows[0].n as number, max, days };
}
