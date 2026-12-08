const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const connectDB = require('./config/db');
const { seedQuestionsIfEmpty } = require('./utils/seedQuestions');
const authRoutes = require('./routes/authRoutes');
const testRoutes = require('./routes/testRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust Vercel / reverse-proxy headers so express-rate-limit identifies clients accurately
app.set('trust proxy', 1);

app.use(helmet());

const allowedOrigins = env.clientUrl.split(',').map((o) => o.trim()).filter(Boolean);
if (process.env.VERCEL_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
}
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));

if (env.nodeEnv !== 'test') {
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts. Please try again later.' },
  });
  app.use('/api/auth', authLimiter);
}

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Ensure MongoDB connection and initial seed on serverless cold starts
app.use(async (_req, _res, next) => {
  if (env.nodeEnv === 'test') {
    return next();
  }
  try {
    await connectDB();
    if (!globalThis.__assessiqSeededPromise) {
      globalThis.__assessiqSeededPromise = seedQuestionsIfEmpty().catch((err) => {
        globalThis.__assessiqSeededPromise = null;
        console.error('[Seed Error]', err.message);
      });
    }
    await globalThis.__assessiqSeededPromise;
    return next();
  } catch (err) {
    return next(err);
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
