require('dotenv').config();
const mongoose = require('mongoose');
const CrimeIncident = require('./models/CrimeIncident');

// Coordinates for major Indian cities to cluster incidents around
const CITIES = [
  { name: 'Mumbai', lat: 19.0760, lng: 72.8777, district: 'Mumbai Suburban', state: 'Maharashtra' },
  { name: 'Delhi', lat: 28.7041, lng: 77.1025, district: 'New Delhi', state: 'Delhi' },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, district: 'Bangalore Urban', state: 'Karnataka' },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, district: 'Hyderabad', state: 'Telangana' },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707, district: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Kolkata', lat: 22.5726, lng: 88.3639, district: 'Kolkata', state: 'West Bengal' },
  { name: 'Jamtara', lat: 23.9679, lng: 86.8217, district: 'Jamtara', state: 'Jharkhand' }, // Cybercrime Hub
  { name: 'Mewat', lat: 27.5530, lng: 76.6346, district: 'Nuh', state: 'Haryana' }, // Fraud Cluster
  { name: 'Surat', lat: 21.1702, lng: 72.8311, district: 'Surat', state: 'Gujarat' },
  { name: 'Pune', lat: 18.5204, lng: 73.8567, district: 'Pune', state: 'Maharashtra' }
];

const CRIME_TYPES = ['cyber', 'ficn', 'arrest', 'scam', 'fraud_ring', 'other'];
const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'investigating', 'closed', 'resolved'];

// Helper to generate a random offset around a center point (in degrees)
// ~1 degree is about 111km. We want a spread of up to ~15km, so +/- 0.15 degrees.
function getRandomCoordinate(centerLat, centerLng, maxOffset = 0.15) {
  const latOffset = (Math.random() - 0.5) * 2 * maxOffset;
  const lngOffset = (Math.random() - 0.5) * 2 * maxOffset;
  return { lat: centerLat + latOffset, lng: centerLng + lngOffset };
}

// Generate a random date in the past N days
function getRandomDate(daysBack = 90) {
  const now = new Date();
  const pastDate = new Date(now.getTime() - (Math.random() * daysBack * 24 * 60 * 60 * 1000));
  return pastDate;
}

async function seedIncidents() {
  try {
    // Note: ensure process.env.MONGO_URI is set before running
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/drishti';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Check existing count to avoid duplicate seeding (or clear existing)
    const existingCount = await CrimeIncident.countDocuments();
    if (existingCount > 0) {
      console.log(`Found ${existingCount} existing incidents. Clearing old data for fresh seed...`);
      await CrimeIncident.deleteMany({});
    }

    const incidents = [];
    const TOTAL_INCIDENTS = 600;

    for (let i = 0; i < TOTAL_INCIDENTS; i++) {
      // Pick a random city
      const cityData = CITIES[Math.floor(Math.random() * CITIES.length)];
      
      // Generate randomized coords around the city
      const coords = getRandomCoordinate(cityData.lat, cityData.lng);
      
      const cType = CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)];
      const severity = SEVERITIES[Math.floor(Math.random() * SEVERITIES.length)];
      
      const reportedAt = getRandomDate(180); // Up to 180 days ago

      incidents.push({
        caseId: `CASE-GEO-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        title: `${cType.toUpperCase()} Incident in ${cityData.district}`,
        description: `A ${severity} severity ${cType} incident reported near ${cityData.name}.`,
        crimeType: cType,
        severity: severity,
        location: {
          type: 'Point',
          coordinates: [coords.lng, coords.lat] // GeoJSON expects [longitude, latitude]
        },
        district: cityData.district,
        city: cityData.name,
        state: cityData.state,
        latitude: coords.lat,
        longitude: coords.lng,
        reportedAt: reportedAt,
        status: STATUSES[Math.floor(Math.random() * STATUSES.length)],
        source: 'Automated Seed'
      });
    }

    // Insert all
    await CrimeIncident.insertMany(incidents);
    console.log(`Successfully seeded ${TOTAL_INCIDENTS} CrimeIncident records!`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding incidents:', error);
    process.exit(1);
  }
}

seedIncidents();
