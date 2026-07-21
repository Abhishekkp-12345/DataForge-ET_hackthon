const express = require('express');
const router  = express.Router();
const adminCtrl = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// All admin routes require authentication + Administrator role
router.use(protect);
router.use(authorizeRoles('Administrator', 'Super Admin'));

// Rate limiting for admin endpoints
const rateLimit = require('express-rate-limit');
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, error: 'Too many requests from this IP' }
});
router.use(adminLimiter);

router.get('/system',        adminCtrl.getSystem);
router.get('/providers',     adminCtrl.getProviders);
router.get('/audit',         adminCtrl.getAuditLogs);
router.get('/dashboard',     adminCtrl.getDashboard);
router.get('/export/csv',    adminCtrl.exportCSV);
router.get('/export/pdf',    adminCtrl.exportPDF);
router.post('/healthcheck',  adminCtrl.runHealthCheck);

module.exports = router;
