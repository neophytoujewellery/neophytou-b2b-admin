import { pool } from "./db";

export async function getActivity() {
  const one = async (sql: string) => (await pool.query(sql)).rows[0].n as number;

  const funnel = {
    discovered: await one(`SELECT count(*)::int AS n FROM leads`),
    enriched: await one(`SELECT count(*)::int AS n FROM leads WHERE enrichment_status = 'done'`),
    scored: await one(`SELECT count(*)::int AS n FROM leads WHERE scoring_status = 'done'`),
    validated: await one(`SELECT count(*)::int AS n FROM leads WHERE email_valid IS NOT NULL`),
    drafted: await one(`SELECT count(*)::int AS n FROM leads WHERE draft_status IN ('generated','approved')`),
    approved: await one(`SELECT count(*)::int AS n FROM leads WHERE draft_status = 'approved'`),
    sent: await one(`SELECT count(*)::int AS n FROM leads WHERE emails_sent > 0`),
  };

  const events = {
    delivered: await one(`SELECT count(*)::int AS n FROM leads WHERE delivered = true`),
    opened: await one(`SELECT count(*)::int AS n FROM leads WHERE opened = true`),
    clicked: await one(`SELECT count(*)::int AS n FROM leads WHERE clicked = true`),
    replied: await one(`SELECT count(*)::int AS n FROM leads WHERE replied = true`),
    bounced: await one(`SELECT count(*)::int AS n FROM leads WHERE bounced = true`),
    unsubscribed: await one(`SELECT count(*)::int AS n FROM leads WHERE unsubscribed = true`),
    complained: await one(`SELECT count(*)::int AS n FROM leads WHERE complained = true`),
  };

  const suppressionTotal = await one(`SELECT count(*)::int AS n FROM suppression`);
  const { rows: suppression } = await pool.query(
    `SELECT email, reason, source, created_at FROM suppression ORDER BY created_at DESC LIMIT 200`
  );

   const jobsTotal = await one(`SELECT count(*)::int AS n FROM jobs`);
  const { rows: jobs } = await pool.query(
    `SELECT id, type, status, exit_code, created_at, finished_at FROM jobs ORDER BY id DESC LIMIT 10`
  );

  const { rows: sentLog } = await pool.query(
    `SELECT id, business_name, email, last_email_at, delivered, opened, clicked, replied, bounced, unsubscribed
     FROM leads WHERE emails_sent > 0 ORDER BY last_email_at DESC NULLS LAST LIMIT 100`
  );

  const { rows: eventLog } = await pool.query(
    `SELECT business_name, email, last_event, last_event_at
     FROM leads WHERE last_event IS NOT NULL OR unsubscribed = true OR bounced = true
     ORDER BY last_event_at DESC NULLS LAST LIMIT 100`
  );

  return { funnel, events, suppression, suppressionTotal, jobs, jobsTotal, sentLog, eventLog, updatedAt: new Date().toISOString() };}