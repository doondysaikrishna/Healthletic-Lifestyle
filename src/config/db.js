const mongoose = require('mongoose');

/**
 * Connect to MongoDB with retry logic and event listeners
 * @param {string} [uri] - Optional MongoDB connection URI override
 * @returns {Promise<typeof mongoose>}
 */
const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (!uri && process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  // Instant in-memory database mode for development without local mongod
  if (process.env.USE_IN_MEMORY_DB === 'true') {
    console.log('[MongoDB] USE_IN_MEMORY_DB is enabled. Initializing embedded in-memory database...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    const conn = await mongoose.connect(memUri);
    console.log(`[MongoDB] Connected to development in-memory database successfully!`);
    return conn;
  }

  try {
    // Attempt connection with short timeout so we can fallback gracefully if local MongoDB is not running
    const conn = await mongoose.connect(uri || 'mongodb://127.0.0.1:27017/healthletic_lifestyle', {
      serverSelectionTimeoutMS: 2000
    });
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}, database: ${conn.connection.name}`);
    return conn;
  } catch (error) {
    if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
      console.warn(`[MongoDB] Could not connect to local MongoDB (${error.message}).`);
      console.log('[MongoDB] Starting embedded in-memory MongoDB server for development...');
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri);
        console.log(`[MongoDB] Connected to development in-memory MongoDB successfully!`);
        return conn;
      } catch (memErr) {
        console.error(`[MongoDB] In-memory MongoDB failed to start: ${memErr.message}`);
      }
    }

    console.error(`[MongoDB] Connection error: ${error.message}`);
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1);
    }
    throw error;
  }
};

/**
 * Disconnect from MongoDB gracefully
 */
const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('[MongoDB] Disconnected successfully');
  } catch (error) {
    console.error(`[MongoDB] Error during disconnect: ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };
