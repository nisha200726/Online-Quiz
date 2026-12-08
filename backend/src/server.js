const app = require('./app');
const connectDB = require('./config/db');
const env = require('./config/env');
const { seedQuestionsIfEmpty } = require('./utils/seedQuestions');
const { sweepExpiredAttempts } = require('./utils/testEvaluator');

let sweeperTimer = null;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const seedResult = await seedQuestionsIfEmpty();
    if (seedResult.seeded) {
      console.log(`Seeded ${seedResult.count} initial exam questions.`);
    }

    // Periodically finalize any expired test attempts in the background
    await sweepExpiredAttempts();
    sweeperTimer = setInterval(() => {
      sweepExpiredAttempts().catch((err) => {
        console.error('[Sweeper Error]', err.message);
      });
    }, 15000);

    const server = app.listen(env.port, () => {
      console.log(`AssessIQ Backend API running on http://localhost:${env.port}`);
    });

    const shutdown = () => {
      if (sweeperTimer) clearInterval(sweeperTimer);
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
