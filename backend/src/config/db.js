import mongoose from 'mongoose';

export async function connectDatabase(env) {
  mongoose.set('strictQuery', true);
  mongoose.set('sanitizeFilter', false);

  const options = {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10_000,
    socketTimeoutMS: 45_000,
    autoIndex: !env.isProduction,
  };

  if (env.mongodbDbName) {
    options.dbName = env.mongodbDbName;
  }

  await mongoose.connect(env.mongodbUri, options);

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseHealth() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const stateCode = mongoose.connection.readyState;
  return {
    status: stateMap[stateCode] || 'unknown',
    readyState: stateCode,
    name: mongoose.connection.name || null,
  };
}

