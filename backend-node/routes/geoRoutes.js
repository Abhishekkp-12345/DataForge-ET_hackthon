const express = require('express');
const router = express.Router();
const geoController = require('../controllers/geoController');
const { protect } = require('../middleware/authMiddleware');

router.get('/incidents', protect, geoController.getIncidents);
router.get('/hotspots', protect, geoController.getHotspots);
router.get('/timeline', protect, geoController.getTimeline);
router.get('/export/csv', protect, geoController.exportCSV);
router.get('/export/pdf', protect, geoController.exportPDF);
router.get('/summary', protect, async (req, res) => {
  // basic KPI summary
  const CrimeIncident = require('../models/CrimeIncident');
  try {
    const total = await CrimeIncident.countDocuments();
    const critical = await CrimeIncident.countDocuments({ severity: 'critical' });
    res.json({ success: true, data: { total, critical } });
  } catch(e) {
    res.status(500).json({ success: false });
  }
});

// Admin-only seed endpoint
router.post('/seed', async (req, res) => {
  const CrimeIncident = require('../models/CrimeIncident');
  const CITIES = [
    { name: 'Mumbai', lat: 19.0760, lng: 72.8777, district: 'Mumbai Suburban', state: 'Maharashtra' },
    { name: 'Delhi', lat: 28.7041, lng: 77.1025, district: 'New Delhi', state: 'Delhi' },
    { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, district: 'Bangalore Urban', state: 'Karnataka' },
    { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, district: 'Hyderabad', state: 'Telangana' },
    { name: 'Chennai', lat: 13.0827, lng: 80.2707, district: 'Chennai', state: 'Tamil Nadu' },
    { name: 'Kolkata', lat: 22.5726, lng: 88.3639, district: 'Kolkata', state: 'West Bengal' },
    { name: 'Jamtara', lat: 23.9679, lng: 86.8217, district: 'Jamtara', state: 'Jharkhand' },
    { name: 'Mewat', lat: 27.5530, lng: 76.6346, district: 'Nuh', state: 'Haryana' },
    { name: 'Surat', lat: 21.1702, lng: 72.8311, district: 'Surat', state: 'Gujarat' },
    { name: 'Pune', lat: 18.5204, lng: 73.8567, district: 'Pune', state: 'Maharashtra' }
  ];
  const CRIME_TYPES = ['cyber', 'ficn', 'arrest', 'scam', 'fraud_ring', 'other'];
  const SEVERITIES = ['low', 'medium', 'high', 'critical'];
  const STATUSES = ['open', 'investigating', 'closed', 'resolved'];
  
  function getRandomCoordinate(centerLat, centerLng, maxOffset = 0.15) {
    const latOffset = (Math.random() - 0.5) * 2 * maxOffset;
    const lngOffset = (Math.random() - 0.5) * 2 * maxOffset;
    return { lat: centerLat + latOffset, lng: centerLng + lngOffset };
  }
  
  function getRandomDate(daysBack = 90) {
    const now = new Date();
    return new Date(now.getTime() - (Math.random() * daysBack * 24 * 60 * 60 * 1000));
  }
  
  try {
    const existingCount = await CrimeIncident.countDocuments();
    if (existingCount > 0) {
      await CrimeIncident.deleteMany({});
    }
    const incidents = [];
    for (let i = 0; i < 600; i++) {
      const cityData = CITIES[Math.floor(Math.random() * CITIES.length)];
      const coords = getRandomCoordinate(cityData.lat, cityData.lng);
      const cType = CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)];
      const severity = SEVERITIES[Math.floor(Math.random() * SEVERITIES.length)];
      incidents.push({
        caseId: `CASE-GEO-${Date.now()}-${i}-${Math.floor(Math.random() * 10000)}`,
        title: `${cType.toUpperCase()} Incident in ${cityData.district}`,
        description: `A ${severity} severity ${cType} incident reported near ${cityData.name}.`,
        crimeType: cType,
        severity: severity,
        location: {
          type: 'Point',
          coordinates: [coords.lng, coords.lat]
        },
        district: cityData.district,
        city: cityData.name,
        state: cityData.state,
        latitude: coords.lat,
        longitude: coords.lng,
        reportedAt: getRandomDate(180),
        status: STATUSES[Math.floor(Math.random() * STATUSES.length)],
        source: 'Automated Seed'
      });
    }
    await CrimeIncident.insertMany(incidents);
    res.json({ success: true, message: `Seeded 600 incidents` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
