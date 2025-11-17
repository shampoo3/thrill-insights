// pages/index.js
import Head from 'next/head';
import Link from 'next/link';

export default function Home() {
  return (
    <>
      <Head>
        <title>Business Insight Engine (Demo)</title>
      </Head>

      <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
        <div className="container">
          <Link href="/" className="navbar-brand">Insights</Link>

          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
            <span className="navbar-toggler-icon"></span>
          </button>

          <div id="navMenu" className="collapse navbar-collapse">
            <ul className="navbar-nav ms-auto">
              <li className="nav-item">
                <Link href="/insights" className="nav-link">Insights</Link>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <main className="container py-5">
        <div className="row">
          <div className="col-md-8">
            <h1 className="mb-3">Business Insight Engine</h1>
            <p className="lead">
              This demo runs anomaly detection on mock analytics data and produces human-friendly insights.
            </p>

            <div className="card mb-3">
              <div className="card-body">
                <h5 className="card-title">What to do next</h5>
                <ol>
                  <li>Open <Link href="/insights">/insights</Link> to view insights.</li>
                  {/* <li>Push the repo to GitHub and deploy to Vercel.</li> */}
                </ol>
              </div>
            </div>

          </div>

          <div className="col-md-4">
            <h5>Quick links</h5>
            <div className="d-grid gap-2">
              <Link href="/insights" className="btn btn-outline-primary">Open Insights</Link>
              {/* <a className="btn btn-outline-secondary" href="https://vercel.com" target="_blank" rel="noreferrer">Deploy to Vercel</a> */}
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-light py-3 mt-auto">
        <div className="container text-center">
          <small>Made with ❤️ using Next.js and Bootstrap</small>
        </div>
      </footer>
    </>
  );
}
