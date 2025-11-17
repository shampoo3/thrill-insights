// lib/insights.js
// Core detection and insight generation

function mean(arr) {
  if (!arr.length) return 0;
  return arr.reduce((s, x) => s + x, 0) / arr.length;
}
function stddev(arr) {
  const m = mean(arr);
  const v = arr.reduce((s, x) => s + (x - m) ** 2, 0) / (arr.length || 1);
  return Math.sqrt(v);
}
function pctChange(base, current) {
  if (base === 0) return current === 0 ? 0 : 100;
  return ((current - base) / Math.abs(base)) * 100;
}

function groupByPage(records) {
  const map = new Map();
  for (const r of records) {
    const page = r.page || 'unknown';
    if (!map.has(page)) map.set(page, []);
    map.get(page).push(r);
  }
  return map;
}

function aggregateWindow(records, startTs, endTs) {
  const agg = {
    pageViews: 0,
    sessions: 0,
    conversions: 0,
    avgSessionDurationSum: 0,
    bounceRateSum: 0,
    loadTimeSum: 0,
    rows: 0,
  };
  for (const r of records) {
    const t = new Date(r.timestamp).getTime();
    if (t >= startTs && t <= endTs) {
      agg.pageViews += r.pageViews || 0;
      agg.sessions += r.sessions || 0;
      agg.conversions += r.conversions || 0;
      agg.avgSessionDurationSum += r.avgSessionDuration || 0;
      agg.bounceRateSum += (r.bounceRate || 0);
      agg.loadTimeSum += (r.loadTime || 0);
      agg.rows++;
    }
  }
  const avgSessionDuration = agg.rows ? (agg.avgSessionDurationSum / agg.rows) : 0;
  const bounceRate = agg.rows ? (agg.bounceRateSum / agg.rows) : 0;
  const loadTime = agg.rows ? (agg.loadTimeSum / agg.rows) : 0;
  const conversionRate = agg.sessions ? (agg.conversions / agg.sessions) : 0;

  return { ...agg, avgSessionDuration, bounceRate, loadTime, conversionRate };
}

export function analyzeData({ pageviews_hourly = [], useractions_hourly = [], performance_hourly = [] }) {
  const idx = new Map();

  function upsertFrom(records, source) {
    for (const r of records) {
      const key = `${r.page}__${r.timestamp}`;
      if (!idx.has(key)) idx.set(key, { page: r.page, timestamp: r.timestamp, pageCategory: r.pageCategory || r.category || 'Unknown', referrer: r.referrer || null, deviceType: r.deviceType || null, region: r.region || null });
      const obj = idx.get(key);
      if (source === 'pv') {
        obj.pageViews = (obj.pageViews || 0) + (r.pageViews || 0);
        obj.sessions = (obj.sessions || 0) + (r.sessions || 0);
      } else if (source === 'ua') {
        obj.conversions = (obj.conversions || 0) + (r.conversions || 0);
        obj.events = (obj.events || 0) + (r.events || 0);
        obj.avgSessionDuration = r.avgSessionDuration || obj.avgSessionDuration || 0;
        obj.bounceRate = r.bounceRate || obj.bounceRate || 0;
      } else if (source === 'perf') {
        obj.loadTime = r.loadTime || obj.loadTime || 0;
        obj.firstContentfulPaint = r.firstContentfulPaint || obj.firstContentfulPaint || 0;
      }
    }
  }

  upsertFrom(pageviews_hourly, 'pv');
  upsertFrom(useractions_hourly, 'ua');
  upsertFrom(performance_hourly, 'perf');

  const unified = Array.from(idx.values());

  if (unified.length === 0) {
    return [{
      type: 'NoData',
      metric: 'none',
      page: null,
      change: '0%',
      businessInsight: 'No data available to analyze.',
      suggestedAction: 'Make sure the ETL pipeline populates pageviews_hourly/useractions_hourly/performance_hourly.',
      impactScore: 0
    }];
  }

  const timestamps = unified.map(u => new Date(u.timestamp).getTime()).sort((a,b)=>a-b);
  const latest = timestamps[timestamps.length - 1];
  const H = 3600 * 1000;
  const recentStart = latest - 6 * H + 1;
  const recentEnd = latest;
  const prev24Start = latest - 30 * H + 1;
  const prev24End = latest - 6 * H;

  const byPage = groupByPage(unified);

  const insights = [];

  for (const [page, records] of byPage.entries()) {
    const recentAgg = aggregateWindow(records, recentStart, recentEnd);
    const histAgg = aggregateWindow(records, prev24Start, prev24End);

    const histPageViewsPerHour = histAgg.rows ? (histAgg.pageViews / histAgg.rows) : 0;
    const histSessionsPerHour = histAgg.rows ? (histAgg.sessions / histAgg.rows) : 0;
    const histConvRate = histAgg.conversionRate;
    const histAvgSessionDuration = histAgg.avgSessionDuration;
    const histLoadTime = histAgg.loadTime;

    const recentHours = recentAgg.rows || 1;
    const recentPageViewsPerHour = recentAgg.pageViews / recentHours;
    const recentSessionsPerHour = recentAgg.sessions / recentHours;
    const recentConvRate = recentAgg.conversionRate;
    const recentAvgSessionDuration = recentAgg.avgSessionDuration;
    const recentLoadTime = recentAgg.loadTime;

    const pvPct = pctChange(histPageViewsPerHour, recentPageViewsPerHour);
    const convPct = pctChange(histConvRate, recentConvRate);
    const sessionDurPct = pctChange(histAvgSessionDuration, recentAvgSessionDuration);
    const loadTimePct = pctChange(histLoadTime, recentLoadTime);

    const histPageViewsPerHourSamples = [];
    for (const r of records) {
      const t = new Date(r.timestamp).getTime();
      if (t >= prev24Start && t <= prev24End) {
        histPageViewsPerHourSamples.push(r.pageViews || 0);
      }
    }
    const histMean = mean(histPageViewsPerHourSamples);
    const histStd = stddev(histPageViewsPerHourSamples);
    const recentTotalPv = recentAgg.pageViews;
    const z = histStd ? ((recentPageViewsPerHour - histMean) / histStd) : 0;

    const anomalyTypes = [];

    if (Math.abs(z) >= 2.5) {
      anomalyTypes.push({ name: (z > 0) ? 'Traffic Surge' : 'Traffic Drop', z });
    }

    if (recentAvgSessionDuration && histAvgSessionDuration && sessionDurPct <= -20) {
      anomalyTypes.push({ name: 'Session Duration Drop', changePct: sessionDurPct });
    }

    if (recentConvRate !== undefined && histConvRate !== undefined && convPct <= -20) {
      anomalyTypes.push({ name: 'Conversion Drop', changePct: convPct });
    }

    if (recentLoadTime && histLoadTime && loadTimePct >= 50) {
      anomalyTypes.push({ name: 'Performance Degradation - Load Time', changePct: loadTimePct });
    }

    if (anomalyTypes.length === 0) continue;

    const sampleRec = records.find(r => new Date(r.timestamp).getTime() >= recentStart) || records[0] || {};
    const ref = sampleRec.referrer || 'direct/unknown';
    const device = sampleRec.deviceType || 'unknown';
    const category = sampleRec.pageCategory || 'General';
    const region = sampleRec.region || 'Global';

    const pvMagnitude = Math.abs(pvPct);
    const convMagnitude = Math.abs(convPct);
    const estLostConversions = Math.max(0, (histConvRate - recentConvRate)) * recentAgg.sessions;
    let impactScore = Math.min(100, Math.round(Math.log1p(Math.abs(recentAgg.pageViews)) * 5 + convMagnitude * 1.5 + pvMagnitude * 0.5 + estLostConversions * 2));

    const primary = anomalyTypes[0];
    let insightText = '';
    let suggestedAction = '';

    if (primary.name === 'Traffic Surge') {
      insightText = `Page views surged by ${Math.round(pvPct)}% over last 6 hours vs recent baseline. Traffic source appears to be ${ref}. Device split shows ${device}. Category: ${category}. Region: ${region}.`;
      insightText += ' Possible causes: marketing campaign, social post going viral, or paid promotion.';
      suggestedAction = `Check recent marketing posts/UTM tags, monitor server and checkout for capacity. If campaign intentional, consider increasing budget for ${region} / ${device}.`;
      if (recentConvRate < histConvRate) {
        insightText += ' Conversions are not keeping up with traffic — may be low-quality traffic or checkout friction.';
        suggestedAction += ' Investigate checkout funnel and conversion paths (payment gateway, form errors).';
      }
    } else if (primary.name === 'Traffic Drop') {
      insightText = `Traffic dropped by ${Math.round(pvPct)}% in the last 6 hours vs previous day baseline. Referrer: ${ref}, device: ${device}, region: ${region}.`;
      suggestedAction = 'Check marketing campaign status, verify redirects & tracking tags, and check search ranking/ads budget.';
    } else if (primary.name === 'Conversion Drop') {
      insightText = `Conversion rate decreased by ${Math.round(convPct)}% on ${page}. Users are reaching the page but are not converting. Device: ${device}, Referrer: ${ref}.`;
      suggestedAction = 'Investigate checkout logs, payment gateway errors, recent frontend deployments, and form validation errors. Rollback recent changes if needed.';
    } else if (primary.name === 'Session Duration Drop') {
      insightText = `Avg session duration decreased by ${Math.round(sessionDurPct)}% on ${page}. This often indicates content or UX issues.`;
      suggestedAction = 'Check whether page content changed, images not loading, or A/B experiment rolled out. Review viewport/mobile experience for device: ' + device + '.';
    } else if (primary.name.includes('Performance Degradation')) {
      insightText = `Mobile load time increased by ${Math.round(loadTimePct)}% on ${page}. This correlates with a bounce rate increase.`;
      suggestedAction = 'Check image sizes, lazy-loading, CDN cache headers and any recent frontend bundles. Prioritize fixes for mobile users.';
    } else {
      insightText = `${primary.name} detected with change ${Math.round(pvPct)}%`;
      suggestedAction = 'Investigate further.';
    }

    const insightObj = {
      type: primary.name,
      metric: primary.name.includes('Traffic') ? 'PageViews' : (primary.name.includes('Conversion') ? 'ConversionRate' : (primary.name.includes('Performance') ? 'LoadTime' : 'Other')),
      page,
      pageCategory: category,
      referrer: ref,
      deviceType: device,
      region,
      change: `${Math.round(pvPct)}%`,
      recent: {
        pageViews: recentAgg.pageViews,
        sessions: recentAgg.sessions,
        conversions: recentAgg.conversions,
        conversionRate: Number((recentConvRate * 100).toFixed(2)),
        avgSessionDuration: Number(recentAvgSessionDuration.toFixed(1)),
        loadTime: Number(recentLoadTime.toFixed(2))
      },
      historical: {
        pageViewsPerHour: Number(histPageViewsPerHour.toFixed(2)),
        conversionRate: Number((histConvRate * 100).toFixed(2)),
        avgSessionDuration: Number(histAvgSessionDuration.toFixed(1)),
        loadTime: Number(histLoadTime.toFixed(2))
      },
      businessInsight: insightText,
      suggestedAction,
      impactScore,
      detectedAt: new Date().toISOString()
    };

    // Add 12-hour trend (sparklines)
    const trendSamples = records
      .slice()
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .filter(r => {
        const t = new Date(r.timestamp).getTime();
        return t >= (recentStart - 12 * 3600 * 1000); // last 12 hours
      })
      .map(r => ({ ts: r.timestamp, pv: r.pageViews || 0 }));

    insightObj.trend = trendSamples;

    insights.push(insightObj);
  }

  insights.sort((a, b) => (b.impactScore || 0) - (a.impactScore || 0));

  return insights;
}
