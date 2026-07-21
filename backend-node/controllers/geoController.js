const CrimeIncident = require('../models/CrimeIncident');
const { Parser } = require('json2csv');
const PDFDocument = require('pdfkit');

exports.getIncidents = async (req, res) => {
  try {
    const { 
      crimeType, severity, district, city, status,
      startDate, endDate, search, limit = 500, page = 1,
      swLat, swLng, neLat, neLng 
    } = req.query;

    let query = {};

    if (crimeType) query.crimeType = crimeType;
    if (severity) query.severity = severity;
    if (district) query.district = district;
    if (city) query.city = city;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.reportedAt = {};
      if (startDate) query.reportedAt.$gte = new Date(startDate);
      if (endDate) query.reportedAt.$lte = new Date(endDate);
    }

    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { caseId: new RegExp(search, 'i') }
      ];
    }

    if (swLat && swLng && neLat && neLng) {
      // Bounding box query
      query.location = {
        $geoWithin: {
          $box: [
            [parseFloat(swLng), parseFloat(swLat)],
            [parseFloat(neLng), parseFloat(neLat)]
          ]
        }
      };
    }

    const parsedLimit = parseInt(limit);
    const parsedPage = parseInt(page);
    const skip = (parsedPage - 1) * parsedLimit;

    const incidents = await CrimeIncident.find(query)
      .sort({ reportedAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .lean();

    const total = await CrimeIncident.countDocuments(query);

    res.status(200).json({
      success: true,
      data: incidents,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(total / parsedLimit)
      }
    });

  } catch (error) {
    console.error('Error fetching incidents:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch incidents' });
  }
};

exports.getHotspots = async (req, res) => {
  try {
    // Group incidents by district to dynamically calculate hotspots
    const hotspots = await CrimeIncident.aggregate([
      {
        $group: {
          _id: "$district",
          count: { $sum: 1 },
          severityScore: {
            $sum: {
              $switch: {
                branches: [
                  { case: { $eq: ["$severity", "critical"] }, then: 10 },
                  { case: { $eq: ["$severity", "high"] }, then: 5 },
                  { case: { $eq: ["$severity", "medium"] }, then: 2 }
                ],
                default: 1
              }
            }
          },
          lastIncident: { $max: "$reportedAt" }
        }
      },
      {
        $project: {
          name: "$_id",
          count: 1,
          intensity: { $divide: ["$severityScore", "$count"] },
          lastIncident: 1,
          _id: 0
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Format for frontend
    const formattedHotspots = hotspots.map((h, i) => ({
      rank: i + 1,
      name: h.name,
      count: h.count,
      intensity: h.intensity.toFixed(1),
      pct: Math.min(100, Math.round((h.count / (hotspots[0]?.count || 1)) * 100)),
      lastIncident: h.lastIncident
    }));

    res.status(200).json({ success: true, data: formattedHotspots });
  } catch (error) {
    console.error('Error calculating hotspots:', error);
    res.status(500).json({ success: false, error: 'Failed to calculate hotspots' });
  }
};

exports.getTimeline = async (req, res) => {
  try {
    // Basic timeline fetching for playback. We return limited fields.
    const { days = 30 } = req.query;
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - parseInt(days));

    const incidents = await CrimeIncident.find({ reportedAt: { $gte: pastDate } })
      .select('location crimeType severity reportedAt district')
      .sort({ reportedAt: 1 })
      .lean();

    res.status(200).json({ success: true, data: incidents });
  } catch (error) {
    console.error('Error fetching timeline:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch timeline data' });
  }
};

exports.exportCSV = async (req, res) => {
  try {
    const { crimeType, severity, district, status, startDate, endDate, search } = req.query;
    let query = {};
    if (crimeType) query.crimeType = crimeType;
    if (severity) query.severity = severity;
    if (district) query.district = district;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.reportedAt = {};
      if (startDate) query.reportedAt.$gte = new Date(startDate);
      if (endDate) query.reportedAt.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { caseId: new RegExp(search, 'i') }
      ];
    }

    const incidents = await CrimeIncident.find(query).sort({ reportedAt: -1 }).lean();
    
    if (!incidents.length) return res.status(404).send('No records found to export.');

    const fields = ['caseId', 'title', 'crimeType', 'severity', 'district', 'city', 'latitude', 'longitude', 'status', 'reportedAt'];
    const opts = { fields };
    const parser = new Parser(opts);
    const csv = parser.parse(incidents);

    res.header('Content-Type', 'text/csv');
    res.attachment('geo_incidents.csv');
    return res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Export failed' });
  }
};

exports.exportPDF = async (req, res) => {
  try {
    // simplified PDF export for hackathon
    const doc = new PDFDocument();
    let filename = 'geo_incidents.pdf';
    res.setHeader('Content-disposition', 'attachment; filename="' + filename + '"');
    res.setHeader('Content-type', 'application/pdf');

    doc.pipe(res);
    doc.fontSize(18).text('Geo Intelligence Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text('Generated on: ' + new Date().toLocaleString());
    doc.moveDown();

    const { district } = req.query;
    doc.text(`Active Filters: District: ${district || 'All'}`);
    doc.moveDown();

    const incidents = await CrimeIncident.find(req.query.district ? { district } : {}).limit(50).sort({ reportedAt: -1 });
    
    incidents.forEach(i => {
      doc.fontSize(10).text(`[${i.reportedAt.toISOString().split('T')[0]}] ${i.caseId} - ${i.title} (${i.severity.toUpperCase()}) - ${i.district}`);
    });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).send('Export failed');
  }
};
