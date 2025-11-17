// pages/api/insights/daily-report.js
import { analyzeData } from '../../../lib/insights';
import { fetchMockData } from '../../../lib/mockData';

export default async function handler(req, res) {
  try {
    // dynamic import of PDFKit to avoid bundling issues on Vercel
    const PDFDocument = (await import('pdfkit')).default;

    // get data
    const data = fetchMockData();
    const insights = analyzeData(data).slice(0, 10);

    // create PDF in memory
    const doc = new PDFDocument({ margin: 40 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    const endPromise = new Promise((resolve, reject) => {
      doc.on('end', () => resolve());
      doc.on('error', (err) => reject(err));
    });

    // Build PDF content
    doc.fontSize(20).text('Daily Insights Summary', { underline: true });
    doc.moveDown();
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();

    if (!insights || insights.length === 0) {
      doc.fontSize(12).text('No insights found for the selected period.');
    } else {
      insights.forEach((ins, idx) => {
        doc.fontSize(14).text(`${idx + 1}. ${ins.type} — ${ins.page}`);
        doc.fontSize(10).fillColor('black')
           .text(`Change: ${ins.change} • Impact: ${ins.impactScore}`);
        doc.moveDown(0.2);
        doc.fontSize(10).text(ins.businessInsight || 'No insight text available.');
        doc.moveDown(0.2);
        doc.fontSize(10).text(`Suggested action: ${ins.suggestedAction || '-'}`);
        doc.moveDown();
      });
    }

    doc.end();
    await endPromise;

    const pdfBuffer = Buffer.concat(chunks);

    // send buffer as response
    const filename = `insights-report-${new Date().toISOString().slice(0,10)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.status(200).send(pdfBuffer);
  } catch (err) {
    console.error('PDF generation error (server):', err);
    // Return a JSON error so you can see it in the browser/devtools if needed
    res.status(500).json({ error: 'Failed to generate report', detail: String(err && err.stack ? err.stack : err) });
  }
}
