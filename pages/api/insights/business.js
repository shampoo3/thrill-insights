// pages/api/insights/business.js
import { analyzeData } from '../../../lib/insights';
import { fetchMockData } from '../../../lib/mockData';
import { fetchFromDB } from '../../../lib/dbClient';

let cache = { ts: 0, ttl: 10 * 60 * 1000, value: null };

export default async function handler(req, res) {
  try {
    const now = Date.now();
    if (cache.value && now - cache.ts < cache.ttl) {
      return res.status(200).json({ cached: true, generatedAt: new Date(cache.ts).toISOString(), insights: cache.value });
    }

    let data;
    const useDB = process.env.USE_DB === 'true';
    if (useDB) {
      try {
        data = await fetchFromDB();
      } catch (err) {
        console.error('DB fetch failed, falling back to mock data:', err.message);
        data = fetchMockData();
      }
    } else {
      data = fetchMockData();
    }

    const insights = analyzeData(data);
    const top5 = insights.slice(0, 5);
    cache = { ts: now, value: top5, ttl: cache.ttl };

    return res.status(200).json({ cached: false, generatedAt: new Date(now).toISOString(), insights: top5 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Unexpected error', detail: err.message });
  }
}
