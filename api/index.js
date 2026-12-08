const app = require('../backend/src/app');
const connectDB = require('../backend/src/config/db');
const { seedQuestionsIfEmpty } = require('../backend/src/utils/seedQuestions');

let seededPromise = null;

async function ensureInitialized() {
  await connectDB();
  if (!seededPromise) {
    seededPromise = seedQuestionsIfEmpty().catch((err) => {
      seededPromise = null;
      console.error('[Seed Error]', err.message);
    });
  }
  await seededPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureInitialized();
    return app(req, res);
  } catch (error) {
    console.error('[Vercel API Handler Error]', error);
    return res.status(500).json({ message: 'Database connection failed. Check MONGODB_URI.' });
  }
};
