// lib/dbClient.js
import { Client } from 'pg';

export async function fetchFromDB() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL not set');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const now = new Date();
  const from = new Date(now.getTime() - 36 * 3600 * 1000).toISOString();

  const pvQ = `SELECT page, timestamp, pageviews as "pageViews", sessions, pageCategory, referrer, deviceType, region
               FROM pageviews_hourly WHERE timestamp >= $1 ORDER BY timestamp`;
  const uaQ = `SELECT page, timestamp, conversions, avg_session_duration as "avgSessionDuration", bounce_rate as "bounceRate", sessions
               FROM useractions_hourly WHERE timestamp >= $1 ORDER BY timestamp`;
  const perfQ = `SELECT page, timestamp, load_time as "loadTime", first_contentful_paint as "firstContentfulPaint"
                 FROM performance_hourly WHERE timestamp >= $1 ORDER BY timestamp`;

  const [pvRes, uaRes, perfRes] = await Promise.all([
    client.query(pvQ, [from]),
    client.query(uaQ, [from]),
    client.query(perfQ, [from]),
  ]);

  await client.end();

  const pageviews_hourly = pvRes.rows.map(r => ({ ...r }));
  const useractions_hourly = uaRes.rows.map(r => ({ ...r }));
  const performance_hourly = perfRes.rows.map(r => ({ ...r }));

  return { pageviews_hourly, useractions_hourly, performance_hourly };
}
