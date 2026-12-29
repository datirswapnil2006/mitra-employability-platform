const mongoose = require('mongoose');

let cachedPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mitra_employability';

  cachedPromise = mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  }).then((conn) => {
    console.log(`[MongoDB Connected]: ${conn.connection.host}`);
    return conn;
  }).catch(async (error) => {
    cachedPromise = null;
    if (process.env.VERCEL) {
      console.error(`[MongoDB Connection Error on Vercel]: ${error.message}`);
      throw error;
    }

    console.warn(`[MongoDB Connection Warning]: Could not connect to MongoDB at ${uri}. Falling back to MongoMemoryServer...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create({
        binary: { version: '6.0.12' }
      });
      const memUri = mongod.getUri();
      const conn = await mongoose.connect(memUri);
      console.log(`[MongoMemoryServer Connected]: ${conn.connection.host}`);
      return conn;
    } catch (memErr) {
      console.error(`[MongoDB Connection Error]: ${error.message}`);
      console.error(`Could not initialize MongoMemoryServer fallback: ${memErr.message}`);
      throw memErr;
    }
  });

  return cachedPromise;
};

module.exports = connectDB;
