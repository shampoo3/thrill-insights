// pages/api/insights/daily-report.js
import PDFDocument from 'pdfkit';
import { analyzeData } from '../../../lib/insights';
import { fetchMockData } from '../../../lib/mockData';
import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  try {
    // use mock data (or fetch real)
    const data = fetchMockData();
    const insights = analyzeData(data).slice(0, 10); // top 10 for report

    const reportsDir = path.join(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir);

    const filename = `insights-report-${new Date().toISOString().slice(0,10)}.pdf`;
    const filepath = path.join(reportsDir, filename);

    // Create PDF
    const doc = new PDFDocument({ margin: 40 });
    const writeStream = fs.createWriteStream(filepath);
    doc.pipe(writeStream);

    doc.fontSize(20).text('Daily Insights Summary', { underline: true });
    doc.moveDown();

    doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();

    insights.forEach((ins, idx) => {
      doc.fontSize(14).text(`${idx+1}. ${ins.type} — ${ins.page}`);
      doc.fontSize(10).fillColor('black').text(`Change: ${ins.change} • Impact: ${ins.impactScore}`);
      doc.fontSize(10).text(ins.businessInsight);
      doc.fontSize(10).text(`Suggested action: ${ins.suggestedAction}`);
      doc.moveDown();
    });

    doc.end();

    // wait for the file to be written
    writeStream.on('finish', () => {
      // send the file
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      const fileStream = fs.createReadStream(filepath);
      fileStream.pipe(res);
    });

    writeStream.on('error', (err) => {
      console.error('PDF write error', err);
      res.status(500).json({ error: 'Failed to generate report' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Unexpected error', detail: err.message });
  }
}
