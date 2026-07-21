const express = require('express');
const { getComplaints, createComplaint } = require('../controllers/complaintController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .get(protect, getComplaints)
  .post(protect, createComplaint);

module.exports = router;
