import { getEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Post } from './models/Post.js';

async function bootstrap() {
  const env = getEnv();

  if (!env.cloudinary.configured) {
    console.warn(
      '[WARN] Cloudinary credentials are not set. Image uploads will return 503 until CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are configured.'
    );
  }

  await connectDatabase(env);
  console.log(`[DB] Connected to MongoDB (${env.mongodbDbName || 'default database'}).`);

  // Ensure indexes exist (especially helpful in production where autoIndex is disabled).
  if (env.isProduction) {
    await Promise.all([User.createIndexes(), Post.createIndexes()]);
    console.log('[DB] Verified indexes for users and posts collections.');
  }

  const app = createApp(env);
  const server = app.listen(env.port, () => {
    console.log(
      `[SERVER] VibePost API listening on port ${env.port} (${env.nodeEnv}).`
    );
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[SERVER] Received ${signal}. Shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error('[SERVER] Forced shutdown after timeout.');
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    server.close(async () => {
      try {
        await disconnectDatabase();
        console.log('[DB] Disconnected cleanly.');
        process.exit(0);
      } catch (err) {
        console.error('[DB] Error while disconnecting:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[PROCESS] Unhandled promise rejection:', reason);
    shutdown('unhandledRejection');
  });
  process.on('uncaughtException', (err) => {
    console.error('[PROCESS] Uncaught exception:', err);
    shutdown('uncaughtException');
  });
}

bootstrap().catch((err) => {
  console.error('[BOOTSTRAP] Failed to start VibePost backend:', err.message);
  process.exit(1);
});

