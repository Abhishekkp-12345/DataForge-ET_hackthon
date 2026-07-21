const express = require('express');
const {
  copilotQuery,
  getCopilotHistory,
  generateThreatScore,
  digitalArrestAnalyze,
  citizenShieldAnalyze,
  counterfeitAnalyze
} = require('../controllers/aiController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const threatController = require('../controllers/threatController');

const router = express.Router();

// Admin only (Settings & Metrics)
router.get('/providers', protect, authorizeRoles('Administrator'), require('../controllers/aiController').getProviders);
router.post('/providers', protect, authorizeRoles('Administrator'), require('../controllers/aiController').setProvider);
router.get('/metrics', protect, authorizeRoles('Administrator'), require('../controllers/aiController').getMetrics);

const digitalArrestController = require('../controllers/digitalArrestController');
const counterfeitController = require('../controllers/counterfeitController');
const upload = require('../middleware/uploadMiddleware');

// Police & Admin endpoints
router.post('/copilot', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), copilotQuery);
router.get('/copilot/history/:sessionId', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), getCopilotHistory);
router.post('/threat-score', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), generateThreatScore);
router.post('/citizen-shield', protect, authorizeRoles('Citizen', 'Administrator'), citizenShieldAnalyze);

// Priority 3: Threat Intelligence Routes
router.post('/threat-scan', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), threatController.scanTarget);
router.get('/threat-history', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), threatController.getHistory);
router.get('/threat-history/export/csv', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), threatController.exportCSV);
router.get('/threat-history/export/pdf', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), threatController.exportPDF);
router.post('/threat-history/bulk-delete', protect, authorizeRoles('Administrator'), threatController.bulkDelete);
router.get('/threat-history/:id', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), threatController.getDetails);
router.delete('/threat-history/:id', protect, authorizeRoles('Administrator'), threatController.deleteRecord);

// Priority 4: Digital Arrest Routes
router.post('/digital-arrest', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), upload.single('media'), digitalArrestController.analyzeCall);
router.get('/digital-arrest-history', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), digitalArrestController.getHistory);
router.get('/digital-arrest-history/export/csv', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), digitalArrestController.exportCSV);
router.get('/digital-arrest-history/export/pdf', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), digitalArrestController.exportPDF);
router.get('/digital-arrest-history/:id', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), digitalArrestController.getDetails);
router.delete('/digital-arrest-history/:id', protect, authorizeRoles('Administrator'), digitalArrestController.deleteRecord);

// Priority 5: Counterfeit Routes
router.post('/counterfeit', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), upload.single('note'), counterfeitController.analyzeNote);
router.get('/counterfeit-history', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), counterfeitController.getHistory);
router.get('/counterfeit-history/export/csv', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), counterfeitController.exportCSV);
router.get('/counterfeit-history/export/pdf', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), counterfeitController.exportPDF);
router.get('/counterfeit-history/:id', protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), counterfeitController.getDetails);
router.delete('/counterfeit-history/:id', protect, authorizeRoles('Administrator'), counterfeitController.deleteRecord);

module.exports = router;
