const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async (uri = env.mongodbUri) => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 0) {
    globalThis.__assessiqDbPromise = null;
  }

  if (!globalThis.__assessiqDbPromise) {
    globalThis.__assessiqDbPromise = mongoose
      .connect(uri, {
        bufferCommands: false,
      })
      .catch((error) => {
        globalThis.__assessiqDbPromise = null;
        throw error;
      });
  }

  try {
    return await globalThis.__assessiqDbPromise;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    throw error;
  }
};

module.exports = connectDB;
