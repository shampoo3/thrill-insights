// lib/dbStore.js
import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const DB_FILE = path.join(process.cwd(), 'data', 'insights.db');

async function ensureDb() {
  // ensure data directory
  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
  // open DB
  const db = await open({
    filename: DB_FILE,
    driver: sqlite3.Database
  });

  // create table if not exists
  await db.exec(`
    CREATE TABLE IF NOT EXISTS business_insights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      metricType TEXT,
      page TEXT,
      insightText TEXT,
      suggestedAction TEXT,
      impactScore INTEGER,
      payload JSON,
      detectedAt TEXT
    )
  `);
  return db;
}

export async function saveInsights(insights = []) {
  if (!Array.isArray(insights) || insights.length === 0) return;
  const db = await ensureDb();
  const stmt = await db.prepare(`
    INSERT INTO business_insights (metricType, page, insightText, suggestedAction, impactScore, payload, detectedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  try {
    await db.exec('BEGIN');
    for (const ins of insights) {
      await stmt.run(
        ins.metric || ins.type || 'Unknown',
        ins.page || null,
        ins.businessInsight || '',
        ins.suggestedAction || '',
        ins.impactScore || 0,
        JSON.stringify(ins),
        ins.detectedAt || new Date().toISOString()
      );
    }
    await db.exec('COMMIT');
  } catch (e) {
    await db.exec('ROLLBACK');
    console.error('saveInsights failed', e);
  } finally {
    await stmt.finalize();
    await db.close();
  }
}

export async function getTopInsights(limit = 50) {
  const db = await ensureDb();
  const rows = await db.all(
    `SELECT id, metricType, page, insightText, suggestedAction, impactScore, payload, detectedAt
     FROM business_insights
     ORDER BY detectedAt DESC, impactScore DESC
     LIMIT ?`, [limit]
  );
  await db.close();
  return rows.map(r => ({ ...r, payload: JSON.parse(r.payload) }));
}
