const express = require('express');
const router = express.Router();
const fusionController = require('../controllers/fusionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/alerts', protect, fusionController.getAlerts);
router.get('/alerts/:id', protect, fusionController.getAlert);
router.patch('/alerts/:id/status', protect, fusionController.updateStatus);
router.get('/metrics', protect, fusionController.getMetrics);
router.post('/cycle', protect, fusionController.runCycle);
router.get('/export/:format', protect, fusionController.exportData);

module.exports = router;
