import { analyzeData } from '../../../lib/insights';
import { fetchMockData } from '../../../lib/mockData';
import { saveInsights } from '../../../lib/dbStore';

let cache = { ts: 0, ttl: 10 * 60 * 1000, value: null };

export default async function handler(req, res) {
  try {
    const now = Date.now();
    if (cache.value && now - cache.ts < cache.ttl) {
      return res.status(200).json({ cached: true, generatedAt: new Date(cache.ts).toISOString(), insights: cache.value });
    }

    // always use mock (or optionally use DB)
    const data = fetchMockData();

    const insights = analyzeData(data);
    const top5 = insights.slice(0, 5);

    // Save to DB if env enabled (default true for demo)
    const shouldSave = process.env.SAVE_INSIGHTS !== 'false';
    if (shouldSave) {
      try {
        await saveInsights(top5);
      } catch (e) {
        console.error('Failed to save insights', e);
      }
    }

    cache = { ts: now, value: top5, ttl: cache.ttl || 10 * 60 * 1000 };

    return res.status(200).json({ cached: false, generatedAt: new Date(now).toISOString(), insights: top5 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Unexpected error', detail: err.message });
  }
}
