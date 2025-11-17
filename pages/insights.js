// pages/insights.js
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement
} from 'chart.js';

ChartJS.register(
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement
);

import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';

const Line = dynamic(
  () => import('react-chartjs-2').then((mod) => {
    return function LineWrapper(props) {
      return <mod.Line redraw {...props} />;
    };
  }),
  { ssr: false }
);

function smallChartData(trend) {
  const labels = trend.map(t => new Date(t.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const data = trend.map(t => t.pv);
  return {
    labels,
    datasets: [
      {
        label: 'PageViews',
        data,
        tension: 0.3,
        fill: false,
        borderWidth: 1,
        pointRadius: 0,
      }
    ]
  };
}

const smallOptions = {
  responsive: true,
  animation: false,
  plugins: { legend: { display: false } },
  scales: { x: { display: false }, y: { display: false } },
  elements: { line: { borderColor: 'rgba(13,110,253,0.8)' } }
};

export default function InsightsPage() {
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/insights/business');
      const j = await res.json();
      setInsights(j.insights || []);
    } catch (e) {
      console.error(e);
      setInsights([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <>
      <Head><title>Business Insights</title></Head>
      <div className="container py-5">
        <h1 className="mb-4">Top Insights Today</h1>
        {loading && <div className="alert alert-info">Loading...</div>}

        <div className="row">
          {insights.map((ins, i) => (
            <div className="col-md-6 mb-4" key={i}>
              <div className="card h-100">
                <div className="card-body d-flex">
                  <div style={{width:120, marginRight:12}}>
                    {ins.trend && ins.trend.length > 0 ? (
                      <div style={{height:60}}>
                        <Line data={smallChartData(ins.trend)} options={smallOptions} />
                      </div>
                    ) : null}
                  </div>
                  <div className="flex-grow-1">
                    <h5>{ins.type} — <small className="text-muted">{ins.page}</small></h5>
                    <p className="mb-1">{ins.businessInsight}</p>
                    <div className="small text-muted">Change: {ins.change} • Impact: {ins.impactScore}</div>
                    <div className="mt-2"><strong>Action:</strong> {ins.suggestedAction}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3">
          <button className="btn btn-secondary me-2" onClick={load}>Refresh</button>
          <a className="btn btn-outline-primary" href="/api/insights/daily-report" target="_blank" rel="noreferrer">Download Daily PDF</a>
        </div>
      </div>
    </>
  );
}
