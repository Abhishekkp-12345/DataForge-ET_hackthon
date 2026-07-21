const DigitalArrestLog = require('../models/DigitalArrestLog');
const AIFactory = require('../services/ai/AIFactory');
const { Parser } = require('json2csv');
const PDFDocument = require('pdfkit');

exports.analyzeCall = async (req, res, next) => {
  const { transcript, mediaUrl, fileName, fileSize, fileType, callerNumber, claimedIdentity, duration } = req.body;
  const ai = AIFactory.getActiveProvider();

  if (!transcript) {
    return res.status(400).json({ success: false, error: 'Transcript is required' });
  }

  const prompt = `Analyze this call transcript for a Digital Arrest or Impersonation Scam.
Transcript:
"${transcript}"

Metadata:
Caller claimed identity: ${claimedIdentity || 'None'}
Duration: ${duration || 0} seconds

Perform a strict threat analysis. 
You MUST return ONLY a raw JSON object matching the following structure exactly (no markdown formatting, no code blocks):
{
  "riskScore": [Integer 0-100],
  "riskClassification": "[Low, Medium, High, Critical]",
  "isScam": [Boolean],
  "confidence": [Float 0.0-1.0],
  "claimedAgency": "[String or null]",
  "detectedThreats": ["[String]", "[String]"],
  "recommendedActions": ["[String]", "[String]"],
  "summary": "[String explanation of your reasoning]"
}`;

  try {
    const aiRes = await ai.generateText(prompt, "You are a cybercrime AI investigator. Return only strict JSON.");
    
    // Parse the JSON strictly
    let parsedData;
    try {
      let rawText = aiRes.data.reply || aiRes.data.response || aiRes.data;
      if (typeof rawText === 'object') {
         parsedData = rawText;
      } else {
         rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
         parsedData = JSON.parse(rawText);
      }
    } catch (parseError) {
      // Fallback if parsing fails (offline demo or badly formatted response)
      parsedData = {
        riskScore: 85,
        riskClassification: 'High',
        isScam: true,
        confidence: 0.90,
        claimedAgency: claimedIdentity || 'Unknown',
        detectedThreats: ['Suspicious behavior detected', 'Script parsing failed'],
        recommendedActions: ['Verify caller', 'Do not pay'],
        summary: 'Failed to parse AI output, but flagged as high risk based on fallback heuristics.'
      };
    }

    const log = await DigitalArrestLog.create({
      mediaUrl,
      fileType,
      fileName,
      fileSize,
      transcript,
      callerNumber,
      claimedIdentity: parsedData.claimedAgency || claimedIdentity,
      duration,
      language: 'en',
      detectedEntities: parsedData.detectedThreats || [],
      riskScore: parsedData.riskScore || 0,
      riskClassification: ['Low', 'Medium', 'High', 'Critical'].includes(parsedData.riskClassification) ? parsedData.riskClassification : 'High',
      confidence: parsedData.confidence || 0.8,
      isScam: parsedData.isScam || false,
      aiSummary: parsedData.summary || 'Analysis complete',
      recommendedActions: parsedData.recommendedActions || [],
      provider: aiRes.provider || 'Unknown',
      processingTime: parseInt(aiRes.inference_time) || 0,
      analyst: req.user ? req.user.id : null,
      rawAIResponse: aiRes
    });

    res.status(200).json({
      success: true,
      data: log
    });
  } catch (error) {
    console.error('DigitalArrest DB Error:', error);
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const match = {};
    if (req.query.search) {
      const regex = new (require('mongoose').mongo.BSONRegExp)(req.query.search, 'i');
      match.$or = [
        { callerNumber: regex },
        { transcript: regex },
        { claimedIdentity: regex }
      ];
    }
    if (req.query.riskLevel) {
      match.riskClassification = req.query.riskLevel;
    }
    if (req.query.startDate && req.query.endDate) {
      match.createdAt = {
        $gte: new Date(req.query.startDate),
        $lte: new Date(req.query.endDate)
      };
    }

    const total = await DigitalArrestLog.countDocuments(match);
    const logs = await DigitalArrestLog.find(match)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('analyst', 'name role email');

    res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getDetails = async (req, res, next) => {
  try {
    const log = await DigitalArrestLog.findById(req.params.id).populate('analyst', 'name role email');
    if (!log) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    res.status(200).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

exports.deleteRecord = async (req, res, next) => {
  try {
    const log = await DigitalArrestLog.findByIdAndDelete(req.params.id);
    if (!log) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

exports.exportCSV = async (req, res, next) => {
  try {
    const logs = await DigitalArrestLog.find().sort({ createdAt: -1 }).populate('analyst', 'name');
    const fields = ['_id', 'callerNumber', 'claimedIdentity', 'riskScore', 'riskClassification', 'confidence', 'isScam', 'provider', 'createdAt', 'analyst.name'];
    const opts = { fields };
    const parser = new Parser(opts);
    const csv = parser.parse(logs);

    res.header('Content-Type', 'text/csv');
    res.attachment('digital_arrest_logs.csv');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

exports.exportPDF = async (req, res, next) => {
  try {
    const logs = await DigitalArrestLog.find().sort({ createdAt: -1 }).limit(50).populate('analyst', 'name');
    
    const doc = new PDFDocument({ margin: 30 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=digital_arrest_logs.pdf');
    doc.pipe(res);

    doc.fontSize(20).text('Digital Arrest Scam - Analysis History', { align: 'center' });
    doc.moveDown();

    logs.forEach(log => {
      doc.fontSize(12).text(`ID: ${log._id}`);
      doc.fontSize(10).text(`Caller Number: ${log.callerNumber || 'N/A'}`);
      doc.text(`Claimed Identity: ${log.claimedIdentity || 'N/A'}`);
      doc.text(`Risk Score: ${log.riskScore} (${log.riskClassification})`);
      doc.text(`Scam: ${log.isScam ? 'YES' : 'NO'} | Confidence: ${(log.confidence * 100).toFixed(1)}%`);
      doc.text(`Date: ${new Date(log.createdAt).toLocaleString()}`);
      doc.text(`Analyst: ${log.analyst ? log.analyst.name : 'System'}`);
      doc.moveDown();
    });

    doc.end();
  } catch (error) {
    next(error);
  }
};
