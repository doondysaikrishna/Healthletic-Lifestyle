const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const authRoutes = require('./routes/authRoutes');
const healthRoutes = require('./routes/healthRoutes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Security and utility middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Server system health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Healthletic Lifestyle API is healthy',
    timestamp: new Date().toISOString()
  });
});
app.get('/api/status', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Healthletic Lifestyle API is healthy',
    timestamp: new Date().toISOString()
  });
});

// Mount authentication routes (support both /api/v1/auth and /api/auth)
app.use('/api/v1/auth', authRoutes);
app.use('/api/auth', authRoutes);

// Mount health information routes
app.use('/api/v1/health', healthRoutes);
app.use('/api/health-profile', healthRoutes);

// Catch-all 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl} - Route not found`
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
