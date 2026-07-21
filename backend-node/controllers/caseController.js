const Case = require('../models/Case');

// @desc    Get all cases
// @route   GET /api/cases
// @access  Private
exports.getCases = async (req, res, next) => {
  try {
    const cases = await Case.find().populate('assignedOfficer', 'name role').sort('-createdAt');
    res.status(200).json({ success: true, count: cases.length, data: cases });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new case
// @route   POST /api/cases
// @access  Private/Police
exports.createCase = async (req, res, next) => {
  try {
    req.body.assignedOfficer = req.user.id;
    req.body.caseId = 'CASE-' + Date.now().toString().slice(-6);
    
    const newCase = await Case.create(req.body);
    
    // Index in FAISS
    try {
      const fetch = require('node-fetch');
      await fetch('http://localhost:8000/api/embeddings/index', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_id: newCase.caseId,
          text: `Case ${newCase.caseId}: Title: ${newCase.title}. Type: ${newCase.type}. Status: ${newCase.status}. Description: ${newCase.description || 'No description'}`,
          metadata: { type: 'case', id: newCase._id }
        })
      });
    } catch(e) { /* log removed */ }

    res.status(201).json({ success: true, data: newCase });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Sync all cases to FAISS
// @route   POST /api/cases/sync-rag
// @access  Private/Admin
exports.syncRag = async (req, res, next) => {
  try {
    const cases = await Case.find();
    let count = 0;
    const fetch = require('node-fetch');
    
    for (let c of cases) {
      try {
        await fetch('http://localhost:8000/api/embeddings/index', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doc_id: c.caseId,
            text: `Case ${c.caseId}: Title: ${c.title}. Type: ${c.type}. Status: ${c.status}. Description: ${c.description || 'No description'}`,
            metadata: { type: 'case', id: c._id }
          })
        });
        count++;
      } catch(e) { }
    }
    res.status(200).json({ success: true, message: `Synced ${count} cases to FAISS Vector DB.` });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single case
// @route   GET /api/cases/:id
// @access  Private
exports.getCase = async (req, res, next) => {
  try {
    const caseData = await Case.findById(req.params.id)
      .populate('complaints')
      .populate('evidences');
      
    if (!caseData) return res.status(404).json({ success: false, error: 'Case not found' });
    res.status(200).json({ success: true, data: caseData });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Get Fraud Network Graph
// @route   GET /api/cases/network
// @access  Private
exports.getFraudNetwork = async (req, res, next) => {
  try {
    const FraudNetwork = require('../models/FraudNetwork');
    const networks = await FraudNetwork.find().sort('-lastUpdated').limit(1);
    
    if (networks && networks.length > 0) {
      res.status(200).json({ success: true, data: { nodes: networks[0].nodes, links: networks[0].edges } });
    } else {
      res.status(200).json({ success: true, data: { nodes: [], links: [] } });
    }
  } catch (err) {
    next(err);
  }
};

// @desc    Get Geo Intel Data
// @route   GET /api/cases/geo
// @access  Private
exports.getGeoIntel = async (req, res, next) => {
  try {
    const CrimeHotspot = require('../models/CrimeHotspot');
    const hotspots = await CrimeHotspot.find();
    
    if (hotspots && hotspots.length > 0) {
      res.status(200).json({ success: true, data: hotspots });
    } else {
      // Return empty so frontend can use fallback demo data
      res.status(200).json({ success: true, data: [] });
    }
  } catch (err) {
    next(err);
  }
};

// @desc    Update single case
// @route   PUT /api/cases/:id
// @access  Private
exports.updateCase = async (req, res, next) => {
  try {
    req.body.updatedAt = Date.now();
    const caseData = await Case.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true
    });
    if (!caseData) return res.status(404).json({ success: false, error: 'Case not found' });
    res.status(200).json({ success: true, data: caseData });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

// @desc    Delete single case
// @route   DELETE /api/cases/:id
// @access  Private/Admin
exports.deleteCase = async (req, res, next) => {
  try {
    const caseData = await Case.findByIdAndDelete(req.params.id);
    if (!caseData) return res.status(404).json({ success: false, error: 'Case not found' });
    res.status(200).json({ success: true, data: {} });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

