// lib/mockData.js
export function fetchMockData() {
  const now = Date.now();
  const H = 3600 * 1000;
  const pages = [
    { page: '/coorg-adventure-trek', category: 'Trekking', region: 'South India', basePv: 50 },
    { page: '/maldives-packages', category: 'Beach', region: 'International', basePv: 80 },
    { page: '/leh-ladakh-roadtrip', category: 'Adventure', region: 'North India', basePv: 40 },
    { page: '/kodaikanal-honeymoon', category: 'Romance', region: 'South India', basePv: 20 }
  ];

  const pv = [];
  const ua = [];
  const perf = [];

  for (let h = 35; h >= 0; h--) {
    const ts = new Date(now - h * H);
    for (const p of pages) {
      const noise = Math.round((Math.random() - 0.5) * 10);
      let pageViews = Math.max(0, p.basePv + noise);

      if (p.page === '/coorg-adventure-trek' && h <= 5) {
        pageViews = pageViews * (Math.random() * 4 + 4);
      }

      const loadTimeBase = 2.0 + Math.random() * 0.5;
      const loadTime = (p.page === '/maldives-packages' && h <=5) ? loadTimeBase * 3.5 : loadTimeBase;

      const sessions = Math.round(pageViews * (0.6 + Math.random() * 0.4));
      const conversions = Math.round(sessions * (0.015 + Math.random() * 0.03));

      pv.push({
        page: p.page,
        pageCategory: p.category,
        timestamp: ts.toISOString(),
        pageViews,
        sessions,
        referrer: (h <= 5 && p.page === '/coorg-adventure-trek') ? 'instagram.com' : (Math.random() > 0.8 ? 'facebook.com' : 'organic'),
        deviceType: (Math.random() > 0.6 ? 'mobile' : 'desktop'),
        region: p.region
      });

      ua.push({
        page: p.page,
        pageCategory: p.category,
        timestamp: ts.toISOString(),
        sessions,
        conversions,
        avgSessionDuration: 120 + Math.random() * 200,
        bounceRate: 20 + Math.random() * 40
      });

      perf.push({
        page: p.page,
        pageCategory: p.category,
        timestamp: ts.toISOString(),
        loadTime: Number(loadTime.toFixed(2)),
        firstContentfulPaint: Number((0.5 + Math.random() * 0.7).toFixed(2))
      });
    }
  }

  return { pageviews_hourly: pv, useractions_hourly: ua, performance_hourly: perf };
}
