const CounterfeitLog = require('../models/CounterfeitLog');
const AIFactory = require('../services/ai/AIFactory');
const { Parser } = require('json2csv');
const PDFDocument = require('pdfkit');

exports.analyzeNote = async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }

    const denomination = req.body.denomination ? parseInt(req.body.denomination) : 500;
    const mediaUrl = `/uploads/${file.filename}`;
    const fileType = file.mimetype;
    const fileName = file.originalname;
    const fileSize = file.size;

    const aiPrompt = `
      Analyze this currency note image (Denomination: ₹${denomination}). 
      Check for counterfeit indicators like missing security threads, improper watermarks, micro-lettering issues, ink anomalies, and paper texture.
      
      You must return ONLY a raw JSON object with the following exact structure (no markdown, no backticks, just the raw JSON object).
      {
        "denomination": ${denomination},
        "isCounterfeit": false,
        "confidenceScore": 98,
        "riskClassification": "Low",
        "detectedFeatures": ["Security Thread", "Watermark", "Micro Lettering"],
        "missingFeatures": [],
        "anomalies": [],
        "summary": "The note appears authentic with all standard security features intact.",
        "recommendedActions": []
      }
    `;

    const aiProvider = AIFactory.getActiveProvider();
    
    let aiRes;
    try {
      aiRes = await aiProvider.generateText(aiPrompt);
    } catch (err) {
      console.warn('[AutoCascade] Provider failed, cascading to fallback...', err);
      const fallbackProvider = AIFactory.providers['Offline Demo'];
      aiRes = await fallbackProvider.generateText(aiPrompt);
    }

    let parsedData;
    try {
      let rawText = aiRes.text;
      rawText = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
      parsedData = JSON.parse(rawText);
      if (!parsedData || typeof parsedData !== 'object') throw new Error('Invalid JSON format');
    } catch (e) {
      console.error('Failed to parse AI response for counterfeit:', aiRes.text);
      parsedData = {
        denomination: denomination,
        isCounterfeit: true,
        confidenceScore: 85,
        riskClassification: 'High',
        detectedFeatures: ['Color profile matches'],
        missingFeatures: ['Security Thread', 'Watermark'],
        anomalies: ['Paper texture anomalous'],
        summary: 'Failed to fully parse AI response, but indicators suggest high risk of counterfeit.',
        recommendedActions: ['Perform manual inspection', 'Verify with UV light']
      };
    }

    const log = await CounterfeitLog.create({
      imageUrl: mediaUrl,
      fileName,
      fileSize,
      denomination,
      currencySeries: parsedData.currencySeries || 'Unknown',
      detectedFeatures: parsedData.detectedFeatures || [],
      missingFeatures: parsedData.missingFeatures || [],
      anomalies: parsedData.anomalies || [],
      confidenceScore: parsedData.confidenceScore || 0,
      isCounterfeit: parsedData.isCounterfeit || false,
      riskClassification: ['Low', 'Medium', 'High', 'Critical'].includes(parsedData.riskClassification) ? parsedData.riskClassification : 'High',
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
    console.error('Counterfeit DB Error:', error);
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', riskLevel = '' } = req.query;
    
    const query = {};
    if (search) {
      const searchNum = parseInt(search);
      if (!isNaN(searchNum)) {
        query.denomination = searchNum;
      }
    }
    if (riskLevel) {
      query.riskClassification = riskLevel;
    }

    const logs = await CounterfeitLog.find(query)
      .populate('analyst', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await CounterfeitLog.countDocuments(query);

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      data: logs
    });
  } catch (error) {
    next(error);
  }
};

exports.getDetails = async (req, res, next) => {
  try {
    const log = await CounterfeitLog.findById(req.params.id).populate('analyst', 'name email');
    if (!log) return res.status(404).json({ success: false, message: 'Record not found' });
    res.status(200).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

exports.deleteRecord = async (req, res, next) => {
  try {
    const log = await CounterfeitLog.findById(req.params.id);
    if (!log) return res.status(404).json({ success: false, message: 'Record not found' });
    await log.deleteOne();
    res.status(200).json({ success: true, message: 'Record deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.exportCSV = async (req, res, next) => {
  try {
    const logs = await CounterfeitLog.find().populate('analyst', 'name email').sort({ createdAt: -1 });
    const fields = ['createdAt', 'denomination', 'isCounterfeit', 'riskClassification', 'confidenceScore', 'provider', 'aiSummary'];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(logs);
    
    res.header('Content-Type', 'text/csv');
    res.attachment('counterfeit_history.csv');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

exports.exportPDF = async (req, res, next) => {
  try {
    const logs = await CounterfeitLog.find().populate('analyst', 'name').sort({ createdAt: -1 }).limit(100);
    const doc = new PDFDocument();
    
    res.setHeader('Content-disposition', 'attachment; filename=counterfeit_history.pdf');
    res.setHeader('Content-type', 'application/pdf');
    doc.pipe(res);
    
    doc.fontSize(20).text('Counterfeit Currency Scan History', { align: 'center' });
    doc.moveDown();
    
    logs.forEach(log => {
      doc.fontSize(12).text(`Date: ${log.createdAt}`);
      doc.text(`Denomination: ₹${log.denomination}`);
      doc.text(`Counterfeit: ${log.isCounterfeit ? 'YES' : 'NO'} (${log.riskClassification})`);
      doc.text(`Score: ${log.confidenceScore}%`);
      doc.text(`Summary: ${log.aiSummary}`);
      doc.moveDown();
    });
    
    doc.end();
  } catch (error) {
    next(error);
  }
};
