const Complaint = require('../models/Complaint');

// @desc    Get all complaints
// @route   GET /api/complaints
// @access  Private
exports.getComplaints = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'Citizen') {
      query.citizen = req.user.id;
    }
    
    const complaints = await Complaint.find(query).sort('-createdAt');
    res.status(200).json({ success: true, count: complaints.length, data: complaints });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new complaint
// @route   POST /api/complaints
// @access  Private/Citizen
exports.createComplaint = async (req, res, next) => {
  try {
    req.body.citizen = req.user.id;
    req.body.complaintId = 'COMP-' + Date.now().toString().slice(-6);
    
    const newComplaint = await Complaint.create(req.body);
    res.status(201).json({ success: true, data: newComplaint });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};

