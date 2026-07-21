const ThreatLog = require('../models/ThreatLog');
const AIFactory = require('../services/ai/AIFactory');
const { Parser } = require('json2csv');
const PDFDocument = require('pdfkit');

exports.scanTarget = async (req, res, next) => {
  try {
    const { inputType, inputValue } = req.body;
    
    if (!['IP', 'URL', 'Phone', 'Domain', 'Email'].includes(inputType)) {
      return res.status(400).json({ success: false, message: 'Invalid inputType' });
    }
    if (!inputValue || inputValue.trim() === '') {
      return res.status(400).json({ success: false, message: 'inputValue is required' });
    }

    const normalizedValue = inputValue.trim().toLowerCase();
    
    // Call AI Provider
    const ai = AIFactory.getActiveProvider();
    const systemPrompt = `You are a Threat Intelligence Engine. Analyze the following target and return a strict JSON response.
Target Type: ${inputType}
Target Value: ${normalizedValue}

Provide a comprehensive threat analysis.
Respond ONLY with this JSON schema:
{
  "threatScore": 85,
  "riskLevel": "High", // Enum: Low, Medium, High, Critical
  "category": "Phishing", // Enum: Malware, Phishing, Scam, Safe, Unknown
  "summary": "Short explanation of the threat",
  "recommendation": "Actionable advice",
  "metadata": { "geo": "Unknown", "isp": "Unknown", "reputation": "Poor" }
}`;

    const aiRes = await ai.generateText(`Analyze ${inputType}: ${normalizedValue}`, systemPrompt);
    
    let threatScore = 50;
    let riskLevel = 'Medium';
    let category = 'Unknown';
    let summary = 'Analysis completed.';
    let recommendation = 'Monitor activity.';
    let metadata = {};

    if (aiRes.success && aiRes.data) {
       // We parse the fields if the AI returned JSON object directly in data
       let responseData = aiRes.data;
       
       // Handle case if the data object is wrapped or stringified (depending on provider formatting)
       if (typeof responseData.reply === 'string') {
          try {
             const parsed = JSON.parse(responseData.reply.replace(/```json/g, '').replace(/```/g, ''));
             responseData = parsed;
          } catch(e) {}
       } else if (responseData.conversation && responseData.conversation.reply) {
          try {
             const parsed = JSON.parse(responseData.conversation.reply.replace(/```json/g, '').replace(/```/g, ''));
             responseData = parsed;
          } catch(e) {}
       }
       
       threatScore = responseData.threatScore || 50;
       riskLevel = responseData.riskLevel || 'Medium';
       category = responseData.category || 'Unknown';
       summary = responseData.summary || responseData.aiSummary || summary;
       recommendation = responseData.recommendation || recommendation;
       metadata = responseData.metadata || {};
    }

    const logEntry = await ThreatLog.create({
      inputType,
      inputValue: inputValue.trim(),
      normalizedValue,
      threatScore,
      riskLevel,
      category,
      confidence: aiRes.confidence || 0.85,
      provider: aiRes.provider || 'Unknown',
      analyst: req.user.id,
      scanStatus: aiRes.success ? 'Completed' : 'Failed',
      recommendation,
      aiSummary: summary,
      rawAIResponse: aiRes,
      metadata
    });

    res.status(200).json({ success: true, data: logEntry });
  } catch (err) {
    next(err);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search, inputType, riskLevel, provider, startDate, endDate, sort = '-createdAt' } = req.query;
    
    let query = {};

    if (search) {
       query.$text = { $search: search };
    }
    if (inputType) query.inputType = inputType;
    if (riskLevel) query.riskLevel = riskLevel;
    if (provider) query.provider = provider;
    
    if (startDate || endDate) {
       query.createdAt = {};
       if (startDate) query.createdAt.$gte = new Date(startDate);
       if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const logs = await ThreatLog.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('analyst', 'name email badgeNumber')
      .lean();
      
    const total = await ThreatLog.countDocuments(query);

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: logs
    });
  } catch (err) {
    next(err);
  }
};

exports.getDetails = async (req, res, next) => {
  try {
    const log = await ThreatLog.findById(req.params.id).populate('analyst', 'name email badgeNumber badgeRole');
    if (!log) {
      return res.status(404).json({ success: false, message: 'Threat Log not found' });
    }
    res.status(200).json({ success: true, data: log });
  } catch (err) {
    next(err);
  }
};

exports.deleteRecord = async (req, res, next) => {
  try {
    const log = await ThreatLog.findByIdAndDelete(req.params.id);
    if (!log) {
      return res.status(404).json({ success: false, message: 'Threat Log not found' });
    }
    res.status(200).json({ success: true, message: 'Deleted successfully' });
  } catch (err) {
    next(err);
  }
};

exports.bulkDelete = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Provide an array of ids' });
    }
    await ThreatLog.deleteMany({ _id: { $in: ids } });
    res.status(200).json({ success: true, message: 'Bulk delete successful' });
  } catch (err) {
    next(err);
  }
};

exports.exportCSV = async (req, res, next) => {
  try {
    const logs = await ThreatLog.find().sort('-createdAt').populate('analyst', 'name email').lean();
    
    const fields = ['createdAt', 'inputType', 'inputValue', 'threatScore', 'riskLevel', 'category', 'provider', 'analyst.name'];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(logs);
    
    res.header('Content-Type', 'text/csv');
    res.attachment('threat_history.csv');
    return res.send(csv);
  } catch (err) {
    next(err);
  }
};

exports.exportPDF = async (req, res, next) => {
  try {
    const logs = await ThreatLog.find().sort('-createdAt').limit(100).populate('analyst', 'name email').lean();
    
    const doc = new PDFDocument({ margin: 30, size: 'A4' });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=threat_history.pdf');
    doc.pipe(res);
    
    doc.fontSize(20).text('DRISHTI Threat Intelligence Report', { align: 'center' });
    doc.moveDown();
    
    logs.forEach((log, i) => {
      doc.fontSize(12).font('Helvetica-Bold').text(`[${log.riskLevel}] ${log.inputType}: ${log.inputValue}`);
      doc.fontSize(10).font('Helvetica').text(`Score: ${log.threatScore} | Category: ${log.category} | Provider: ${log.provider}`);
      doc.fontSize(10).text(`Analyst: ${log.analyst ? log.analyst.name : 'Unknown'} | Date: ${new Date(log.createdAt).toLocaleString()}`);
      doc.fontSize(10).text(`Summary: ${log.aiSummary || 'N/A'}`);
      doc.moveDown();
    });
    
    doc.end();
  } catch (err) {
    next(err);
  }
};
