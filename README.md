Project: Business Insight Engine (Thrillophilia-inspired)
Live demo: https://thrill-insights.vercel.app/

A small Next.js app that detects behavioral & performance anomalies from hourly analytics, generates business-friendly insights, and exposes them via an API and simple dashboard.

What this project does:

1. Generates mock analytics for a few travel pages (so the engine can run without any real analytics system).

2. Detects anomalies by comparing the last 6 hours vs the previous 24-hour baseline (z-score threshold, plus heuristic checks).

3. Builds readable insights (what happened, why it likely happened, suggested business actions).

4. Ranks insights by an impactScore and returns the top 5 via an API.

5. Provides a tiny UI at /insights and a downloadable daily PDF report endpoint.

We do not need production analytics to try or demonstrate this — the app uses lib/mockData.js by default.

API (endpoints):

1. GET /api/insights/business

    Returns { cached: boolean, generatedAt: ISO, insights: [ ... up to 5 insight objects ... ] }

    Each insight object contains fields like:

    {
        "type": "Traffic Surge",
        "metric": "PageViews",
        "page": "/coorg-adventure-trek",
        "change": "+340%",
        "pageCategory": "Trekking",
        "referrer": "instagram.com",
        "deviceType": "mobile",
        "region": "South India",
        "recent": { "pageViews": 500, "sessions": 300, "conversionRate": 1.2 },
        "historical": { "pageViewsPerHour": 100 },
        "businessInsight": "...",
        "suggestedAction": "...",
        "impactScore": 78,
        "trend": [ { "ts": "2025-11-18T09:00:00Z", "pv": 120 }, ... ]
    }

2. GET /api/insights/daily-report

    Returns a downloadable PDF summarizing top insights (built in memory and streamed).

Detection logic summary (the important bits):

1. Windowing: recent = last 6 hours; baseline = previous 24 hours.

2. Statistical anomaly: compute mean & stddev for hourly pageViews in baseline; compute z-score for recent average; if |z| >= 2.5 then flag surge/drop.

3. Additional heuristics:

   a. Conversion drop: conversionRate decrease ≥ 20%

   b. Session duration drop: avg session duration decrease ≥ 20%

   c. Load time increase: ≥ 50% increase → performance degradation

4. Correlation & reasoning: combine referrer, deviceType, pageCategory, region with detected metric anomalies to produce a human-readable businessInsight and suggestedAction.

5. Ranking: impactScore heuristic combines magnitude (pageViews) and estimated lost conversions to prioritize top issues.