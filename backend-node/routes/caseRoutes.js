const express = require('express');
const { getCases, createCase, getCase, getFraudNetwork, getGeoIntel, syncRag } = require('../controllers/caseController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/network')
  .get(protect, getFraudNetwork);

router.route('/sync-rag')
  .post(protect, syncRag);

router.route('/geo')
  .get(protect, getGeoIntel);

router.route('/')
  .get(protect, getCases)
  .post(protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), createCase);

router.route('/:id')
  .get(protect, getCase)
  .put(protect, authorizeRoles('Police Officer', 'Cyber Crime Officer', 'Administrator'), require('../controllers/caseController').updateCase)
  .delete(protect, authorizeRoles('Administrator'), require('../controllers/caseController').deleteCase);

module.exports = router;
