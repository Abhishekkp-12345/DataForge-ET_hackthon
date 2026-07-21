const express = require('express');
const router = express.Router();
const predictiveController = require('../controllers/predictiveController');
const { protect } = require('../middleware/authMiddleware');

// All routes are prefixed with /api/predict
// Auth protection on all endpoints
router.use(protect);

router.get('/latest', predictiveController.getLatestForecast);
router.post('/run', predictiveController.runForecast);
router.get('/export/csv', predictiveController.exportCSV);
router.get('/export/pdf', predictiveController.exportPDF);

module.exports = router;
