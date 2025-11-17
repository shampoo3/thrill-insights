// pages/insights.js
import React, { useEffect, useState } from 'react';
import Head from 'next/head';

export default function InsightsPage() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function loadInsights() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/insights/business');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setInsights(Array.isArray(data.insights) ? data.insights : []);
    } catch (err) {
      console.error('Failed to load insights', err);
      setError(err.message || 'Unknown error');
      setInsights([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Head>
        <title>Insights</title>
      </Head>

      <div className="container py-5">
        <h1 className="mb-4">Top Insights</h1>

        {loading && <div className="alert alert-info">Loading insights...</div>}

        {error && <div className="alert alert-danger">Error: {error}</div>}

        {!loading && !error && insights && insights.length === 0 && (
          <div className="alert alert-warning">No insights found.</div>
        )}

        <div className="row">
          {insights && insights.map((ins, i) => (
            <div key={i} className="col-md-6 mb-4">
              <div className="card shadow-sm h-100">
                <div className="card-body d-flex flex-column">
                  <h5 className="card-title">
                    {ins.type} — <small className="text-muted">{ins.page}</small>
                  </h5>

                  <p className="card-text">{ins.businessInsight}</p>

                  <ul className="list-unstyled small">
                    <li><strong>Change:</strong> {ins.change}</li>
                    <li><strong>Device:</strong> {ins.deviceType}</li>
                    <li><strong>Referrer:</strong> {ins.referrer}</li>
                  </ul>

                  <div className="mt-auto">
                    <div className="alert alert-light p-2">
                      <strong>Suggested action:</strong><br />
                      {ins.suggestedAction}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button className="btn btn-secondary mt-3" onClick={loadInsights}>
          Refresh
        </button>
      </div>
    </>
  );
}
