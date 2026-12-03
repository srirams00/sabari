const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const { getDb, SERVER_ROOT } = require('./config/database');
const { verifyCsrf } = require('./middleware/authMiddleware');
const { errorHandler, notFoundHandler } = require('./middleware/errorMiddleware');
const adminRoutes = require('./routes/adminRoutes');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const clientRoutes = require('./routes/clientRoutes');
const contactRoutes = require('./routes/contactRoutes');
const freelancerRoutes = require('./routes/freelancerRoutes');
const portfolioRoutes = require('./routes/portfolioRoutes');
const skillRoutes = require('./routes/skillRoutes');
const { sendSuccess } = require('./utils/response');

function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (same-origin, curl, Node test client) or configured origins
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed.'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Serve validated local image uploads safely
  app.use(
    '/uploads',
    express.static(path.join(SERVER_ROOT, 'uploads'), {
      dotfiles: 'deny',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  // Health check
  app.get('/api/health', (_req, res) => {
    const db = getDb();
    db.prepare('SELECT 1 AS ok').get();
    return sendSuccess(res, 200, 'FreelanceConnect API is healthy.', {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  });

  // CSRF validation for cookie-authenticated state-changing requests
  app.use('/api', verifyCsrf);

  // Register API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/freelancers', freelancerRoutes);
  app.use('/api/skills', skillRoutes);
  app.use('/api/portfolios', portfolioRoutes);
  app.use('/api/clients', clientRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = {
  createApp,
};
