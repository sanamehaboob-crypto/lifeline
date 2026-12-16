const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const connectDB = require('./config/db');

// Import routes
const hospitalRoutes = require('./routes/hospitals');
const authRoutes = require('./routes/auth');
const analyzeRoutes = require('./routes/analyze');
const recommendRoutes = require('./routes/recommend');

const app = express();
app.set('trust proxy', 1);

// ============================================================
// MIDDLEWARE
// ============================================================
app.use(helmet());

const rawCorsOrigins = process.env.CORS_ORIGIN || process.env.CLIENT_URL || '';
const allowedOrigins = rawCorsOrigins
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors(
    allowedOrigins.length > 0 && !allowedOrigins.includes('*')
      ? { origin: allowedOrigins, credentials: true }
      : undefined
  )
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ============================================================
// ROUTES
// ============================================================
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'LifeLine API is running',
    health: '/api/health',
  });
});

app.use('/api/hospitals', hospitalRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/analyze', analyzeRoutes);
app.use('/api/recommend', recommendRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'LifeLine API is running',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

// ============================================================
// START SERVER
// ============================================================
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.warn('⚠️  JWT_SECRET environment variable is not set. Admin authentication will fail.');
  }

  await connectDB();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🏥 LifeLine Server running on port ${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   Health: /api/health\n`);
  });
};

startServer();
