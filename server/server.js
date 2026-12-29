const dns = require('dns');
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}
process.on('unhandledRejection', (reason) => {
  console.error('[Unhandled Rejection at Promise]:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]:', err);
});
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const seedData = require('./seed');

const authRoutes = require('./modules/auth/auth.routes');
const studentRoutes = require('./modules/students/student.routes');
const trainingRoutes = require('./modules/training/training.routes');
const progressRoutes = require('./modules/progress/progress.routes');
const assessmentRoutes = require('./modules/assessments/assessment.routes');
const questionRoutes = require('./modules/assessments/question.routes');
const aiRoutes = require('./modules/ai/ai.routes');
const communicationRoutes = require('./modules/communication/communication.routes');
const analyticsRoutes = require('./modules/analytics/analytics.routes');
const reportRoutes = require('./modules/reports/report.routes');
const supportRoutes = require('./modules/support/support.routes');
const gamificationRoutes = require('./modules/gamification/gamification.routes');
const settingsRoutes = require('./modules/settings/settings.routes');

const app = express();

// Ensure uploads directories exist (use /tmp on Vercel read-only filesystem)
const uploadsDir = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.join(__dirname, 'uploads');
const profilesUploadDir = path.join(uploadsDir, 'profiles');
try {
  if (!fs.existsSync(profilesUploadDir)) {
    fs.mkdirSync(profilesUploadDir, { recursive: true });
  }
} catch (fsErr) {
  console.warn('[Uploads Dir Init Warning]:', fsErr.message);
}

// Middlewares
app.use(cors({ origin: true, credentials: true }));
const cookieParser = require('./middleware/cookieMiddleware');
app.use(cookieParser);
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Ensure DB connection is ready for serverless requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database connection unavailable.' });
  }
});

// Static serving for user uploads
app.use('/uploads', express.static(uploadsDir));
app.use('/api/uploads', express.static(uploadsDir));

// API Module Routes (Mounting on both /api/* and /* for full compatibility)
const routes = [
  ['/auth', authRoutes],
  ['/students', studentRoutes],
  ['/training', trainingRoutes],
  ['/progress', progressRoutes],
  ['/assessments', assessmentRoutes],
  ['/questions', questionRoutes],
  ['/communication', communicationRoutes],
  ['/ai', aiRoutes],
  ['/psychometric', aiRoutes],
  ['/analytics', analyticsRoutes],
  ['/reports', reportRoutes],
  ['/support', supportRoutes],
  ['/gamification', gamificationRoutes],
  ['/settings', settingsRoutes]
];

routes.forEach(([path, routeHandler]) => {
  app.use(`/api${path}`, routeHandler);
  app.use(path, routeHandler);
});

// Health check endpoint
app.get(['/api/health', '/health', '/'], (req, res) => {
  res.json({ status: 'healthy', app: 'MITRA Employability Portal API', timestamp: new Date() });
});

// Error handling
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start local HTTP server only when executed directly (not when imported by Vercel)
if (require.main === module) {
  const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`MITRA EMPLOYABILITY PORTAL API SERVER RUNNING ON PORT ${PORT}`);
      console.log(`Health Check: http://localhost:${PORT}/api/health`);
    });

    // Verify and seed initial data in background without delaying server startup
    seedData().catch((err) => {
      console.error('[System Init Error]:', err.message);
    });
  };

  startServer();
}

module.exports = app;
