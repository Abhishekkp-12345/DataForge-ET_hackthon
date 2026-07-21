const express = require('express');
const router = express.Router();
const graphController = require('../controllers/graphController');
const { protect } = require('../middleware/authMiddleware');

router.post('/seed', graphController.seedGraph);
router.get('/network', protect, graphController.getNetwork);
router.get('/node/:id', protect, graphController.getNode);
router.get('/export/:format', protect, graphController.exportGraph);

module.exports = router;
