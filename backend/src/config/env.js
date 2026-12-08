const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/assessiq_exam',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  testDurationSeconds: parsePositiveInt(process.env.TEST_DURATION_SECONDS, 600),
  questionsPerTest: parsePositiveInt(process.env.QUESTIONS_PER_TEST, 10),
  passingPercentage: Math.min(100, Math.max(1, parsePositiveInt(process.env.PASSING_PERCENTAGE, 60))),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

if (!env.jwtSecret && env.nodeEnv !== 'test') {
  console.warn('[WARN] JWT_SECRET is not set. Set JWT_SECRET in backend/.env before production use.');
  env.jwtSecret = 'dev_fallback_secret_only_for_local_dev';
}

module.exports = env;
