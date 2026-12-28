import fs from 'fs';
import FormData from 'form-data';
import axios from 'axios';
import PDFDocument from 'pdfkit';
import ATSReport from '../models/atsReport.model.js';
import { extractTextFromPDF, analyzeWithAI } from '../services/ats.service.js';

const AI_SERVICE_URL = process.env.PYTHON_AI_SERVICE_URL || 'http://127.0.0.1:8000';

export const analyzeResume = async (req, res) => {
  try {
    const { jobRole } = req.body;
    const resumeFile = req.file;

    if (!resumeFile) {
      return res.status(400).json({ success: false, error: 'No resume file uploaded' });
    }
    if (typeof jobRole !== 'string' || !jobRole.trim() || jobRole.length > 120) {
      return res.status(400).json({ success: false, error: 'Job role is required' });
    }

    let analysis;

    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(resumeFile.path), {
        filename: resumeFile.originalname || 'resume.pdf',
        contentType: 'application/pdf',
      });
      formData.append('jobRole', jobRole);

      const pyResponse = await axios.post(`${AI_SERVICE_URL}/ai/analyze-ats`, formData, {
        headers: { ...formData.getHeaders(), 'x-service-token': process.env.AI_SERVICE_TOKEN },
        timeout: 60000,
      });

      analysis = pyResponse.data.analysis;
    } catch (pyErr) {
      const resumeText = await extractTextFromPDF(resumeFile.path);
      analysis = await analyzeWithAI(resumeText, jobRole);
    }

    const report = new ATSReport({
      jobRole,
      ...analysis,
      userId: req.userId,
      createdAt: new Date(),
    });
    await report.save();

    res.json({ success: true, reportId: report._id });
  } catch (error) {
    res.status(502).json({
      success: false,
      error: 'Analysis failed. Check that the PDF contains readable text and retry.',
    });
  } finally {
    if (req.file) await fs.promises.unlink(req.file.path).catch(() => {});
  }
};

export const getReport = async (req, res) => {
  try {
    const report = await ATSReport.findOne({ _id: req.params.reportId, userId: req.userId }).lean();
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }
    res.json({ success: true, report });
  } catch (error) {
    if (res.headersSent) return res.end();
    res.status(500).json({ success: false, error: 'Report unavailable' });
  }
};

export const downloadReport = async (req, res) => {
  try {
    const report = await ATSReport.findOne({ _id: req.params.reportId, userId: req.userId }).lean();
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=ATS_Report_${req.params.reportId}.pdf`,
    );
    doc.pipe(res);

    doc.fontSize(26).fillColor('#7c3aed').text('ATS Analysis Report', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor('#6b7280').text(`Job Role: ${report.jobRole}`, { align: 'center' });
    doc
      .fontSize(12)
      .text(`Date: ${new Date(report.createdAt).toLocaleDateString()}`, { align: 'center' });
    doc.moveDown(1);

    doc.fontSize(20).fillColor('#111827').text(`Overall ATS Score: ${report.atsScore}/100`);
    doc.fontSize(14).fillColor('#6b7280').text(`Verdict: ${report.verdict}`);
    doc.moveDown(1);

    doc.fontSize(16).fillColor('#111827').text('Category Scores:');
    doc
      .fontSize(12)
      .fillColor('#374151')
      .text(`• Keywords: ${report.keywordScore}/100`)
      .text(`• Format: ${report.formatScore}/100`)
      .text(`• Experience: ${report.experienceScore}/100`)
      .text(`• Skills: ${report.skillsScore}/100`);
    doc.moveDown(1);

    doc.fontSize(16).fillColor('#111827').text('Missing Keywords:');
    (report.missingKeywords || []).forEach((kw) =>
      doc.fontSize(12).fillColor('#ef4444').text(`• ${kw}`),
    );
    doc.moveDown(1);

    doc.fontSize(16).fillColor('#111827').text('Found Keywords:');
    (report.foundKeywords || []).forEach((kw) =>
      doc.fontSize(12).fillColor('#10b981').text(`• ${kw}`),
    );
    doc.moveDown(1);

    doc.fontSize(16).fillColor('#111827').text('AI Suggestions:');
    (report.suggestions || []).forEach((s) => {
      doc.fontSize(13).fillColor('#374151').text(s.title);
      doc.fontSize(11).fillColor('#6b7280').text(`  ${s.description}`);
      doc.moveDown(0.3);
    });
    doc.moveDown(0.5);

    doc.fontSize(16).fillColor('#111827').text('Detailed Analysis:');
    doc.fontSize(12).fillColor('#374151').text(report.detailedAnalysis, { align: 'justify' });

    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, error: 'Report unavailable' });
  }
};
