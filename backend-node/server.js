require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
const rateLimit = require('express-rate-limit');

// Rate limiting
const crypto = require('crypto');
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  handler: (req, res, next, options) => {
    res.status(options.statusCode).json({
      success: false,
      error: 'RateLimitExceeded',
      message: options.message,
      request_id: `err_${crypto.randomBytes(8).toString('hex')}`,
      timestamp: new Date().toISOString()
    });
  }
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use('/api/', apiLimiter);

// Audit Logging Middleware
const auditLogger = require('./middleware/auditMiddleware');
app.use('/api/', auditLogger);

// Static folder for uploads and frontend
const path = require('path');
app.use('/uploads', express.static('uploads'));
app.use(express.static(path.join(__dirname, '../')));

// Routes
const authRoutes = require('./routes/authRoutes');
const aiRoutes = require('./routes/aiRoutes');
const caseRoutes = require('./routes/caseRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const geoRoutes = require('./routes/geoRoutes');
const graphRoutes = require('./routes/graphRoutes');
const fusionRoutes = require('./routes/fusionRoutes');
const predictiveRoutes = require('./routes/predictiveRoutes');
const { getDashboardStats } = require('./controllers/dashboardController');

app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/cases/geo', geoRoutes);
app.use('/api/graph', graphRoutes);
app.use('/api/fusion', fusionRoutes);
app.use('/api/predict', predictiveRoutes);
const adminRoutes = require('./routes/adminRoutes');
app.use('/api/admin', adminRoutes);
app.get('/api/metrics/dashboard', require('./middleware/authMiddleware').protect, getDashboardStats);

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'DRISHTI API Gateway' }));

// Global Error Handler (Standardized API Response)
app.use((err, req, res, next) => {
  const crypto = require('crypto');
  res.status(err.status || 500).json({
    success: false,
    error: err.name || 'Internal Server Error',
    message: err.message || 'An unexpected error occurred.',
    request_id: `err_${crypto.randomBytes(8).toString('hex')}`,
    timestamp: new Date().toISOString()
  });
});

// Database connection
const connectDB = async () => {
  let uri = process.env.MONGODB_URI;

  // Helper to spin up in-memory fallback
  const useMemoryServer = async (reason) => {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      return mongoServer.getUri();
    } catch (err) {
      return 'mongodb://127.0.0.1:27017/drishti_fallback';
    }
  };

  // Use in-memory if no URI or still pointing to localhost
  if (!uri || uri.trim() === '' || uri.includes('localhost:27017')) {
    uri = await useMemoryServer('No Atlas URI configured');
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ MongoDB Connected to', uri.includes('mongodb+srv') ? 'MongoDB Atlas ☁️' : uri);
  } catch (err) {
    // Graceful fallback to in-memory MongoDB
    uri = await useMemoryServer('Atlas unreachable');
    try {
      await mongoose.connect(uri);
      console.log('✅ MongoDB Connected to In-Memory fallback');
    } catch (fallbackErr) {
      return;
    }
  }

  // Seed default demo accounts
  try {
    const User = require('./models/User');
    const bcrypt = require('bcrypt');
    const adminExists = await User.findOne({ email: 'admin@drishti.ai' });
    if (!adminExists) {
      // Clear old demo accounts to avoid conflicts if they exist
      await User.deleteMany({ email: { $regex: '@drishti' } });

      const create = async (name, email, plainPass, role) => {
        const hashedPassword = await bcrypt.hash(plainPass, 10);
        await User.create({ name, email, password: hashedPassword, role });
      };

      await create('Demo Citizen',    'citizen@drishti.ai', 'Citizen@123', 'Citizen');
      await create('Police Officer',  'police@drishti.ai',  'Police@123',  'Police Officer');
      await create('Cyber Inspector', 'cyber@drishti.ai',   'Cyber@123',   'Cyber Crime Officer');
      await create('Bank Analyst',    'bank@drishti.ai',    'Bank@123',    'Bank Officer');
      await create('Telecom Lead',    'telecom@drishti.ai', 'Telecom@123', 'Telecom Officer');
      await create('System Admin',    'admin@drishti.ai',   'Admin@123',   'Administrator');
      
      console.log('✅ Seeded 6 new demo users for Hackathon');
    }
  } catch (seedErr) {
  }
};
connectDB();


// Socket.io setup
io.on('connection', (socket) => {
  socket.on('disconnect', () => {});
});

// Make io globally accessible to routes if needed
app.set('io', io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`DRISHTI API Gateway running on port ${PORT}`);
});
