import { pool } from "./db";
import { SENDABLE } from "./campaign";

export async function getStats() {
  const one = async (sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows[0].n as number;

  const discovered = await one(`SELECT count(*)::int AS n FROM leads`);
  const qualified = await one(`SELECT count(*)::int AS n FROM leads WHERE fit_score >= 45`);
  const fineDiamond = await one(`SELECT count(*)::int AS n FROM leads WHERE fit_category = 'fine_diamond'`);
  const validEmail = await one(`SELECT count(*)::int AS n FROM leads WHERE email_valid = 'valid'`);

  const eligible = await one(
    `SELECT count(*)::int AS n FROM leads l
     WHERE l.email_valid = 'valid' AND l.do_not_contact = false
       AND (l.campaign_status IS NULL OR l.campaign_status = 'not_contacted')
       AND lower(l.email) NOT IN (SELECT email FROM suppression)`
  );

  const sent = await one(`SELECT count(*)::int AS n FROM leads WHERE emails_sent > 0`);
  const delivered = await one(`SELECT count(*)::int AS n FROM leads WHERE delivered = true`);
  const opened = await one(`SELECT count(*)::int AS n FROM leads WHERE opened = true`);
  const clicked = await one(`SELECT count(*)::int AS n FROM leads WHERE clicked = true`);
  const replied = await one(`SELECT count(*)::int AS n FROM leads WHERE replied = true`);
  const bounced = await one(`SELECT count(*)::int AS n FROM leads WHERE bounced = true`);
  const suppressed = await one(`SELECT count(*)::int AS n FROM suppression`);

  const { rows: t } = await pool.query(
    `SELECT count(*) FILTER (WHERE draft_status = 'generated')::int AS to_approve,
            count(*) FILTER (WHERE draft_status = 'approved')::int AS to_send
     FROM leads WHERE ${SENDABLE} AND draft_body IS NOT NULL`
  );
  const applications = await one(
    `SELECT count(*)::int AS n FROM leads WHERE source = 'inbound_application' AND COALESCE(application_status, 'pending') = 'pending'`
  );

  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);

  const { rows: byCountry } = await pool.query(
    `SELECT country,
            count(*)::int AS leads,
            count(*) FILTER (WHERE fit_score >= 45)::int AS qualified,
            count(*) FILTER (WHERE email_valid = 'valid')::int AS valid_email,
            count(*) FILTER (WHERE emails_sent > 0)::int AS sent
     FROM leads GROUP BY country ORDER BY leads DESC`
  );

  const { rows: tiers } = await pool.query(
    `SELECT fit_category, count(*)::int AS n, round(avg(fit_score))::int AS avg
     FROM leads WHERE scoring_status = 'done'
     GROUP BY fit_category ORDER BY avg DESC NULLS LAST`
  );

  return {
    funnel: { discovered, qualified, validEmail, eligible, fineDiamond },
    campaign: { sent, delivered, opened, clicked, replied, bounced, suppressed },
    rates: { delivery: pct(delivered, sent), open: pct(opened, sent), click: pct(clicked, sent), reply: pct(replied, sent), bounce: pct(bounced, sent) },
    todo: { applications, toApprove: t[0].to_approve as number, toSend: t[0].to_send as number },
    byCountry,
    tiers,
    updatedAt: new Date().toISOString(),
  };
}

export async function getLeads(opts: { search?: string; category?: string; country?: string; emailOnly?: boolean; limit?: number } = {}) {
  const { search = "", category = "", country = "", emailOnly = false, limit = 200 } = opts;
  const params: unknown[] = [];
  const where = ["fit_score >= 45"];

  if (search) {
    params.push(`%${search}%`);
    where.push(`(business_name ILIKE $${params.length} OR city ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }
  if (category) {
    params.push(category);
    where.push(`fit_category = $${params.length}`);
  }
  if (country) {
    params.push(country);
    where.push(`country = $${params.length}`);
  }
  if (emailOnly) where.push(`email_valid = 'valid'`);
  params.push(Math.min(Number(limit) || 200, 1000));

  const { rows } = await pool.query(
    `SELECT id, business_name, city, country, fit_score, fit_category,
            email, email_valid, campaign_status, do_not_contact, send_selected
     FROM leads WHERE ${where.join(" AND ")}
     ORDER BY fit_score DESC, id LIMIT $${params.length}`,
    params
  );
  return rows;
}