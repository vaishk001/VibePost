import { Router } from 'express';
import { getDatabaseHealth } from '../config/db.js';

export function createHealthRouter(env) {
  const router = Router();

  router.get('/', (_req, res) => {
    const db = getDatabaseHealth();
    const isHealthy = db.readyState === 1;

    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      data: {
        status: isHealthy ? 'ok' : 'degraded',
        service: 'vibepost-backend',
        environment: env.nodeEnv,
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        database: db,
        cloudinaryConfigured: env.cloudinary.configured,
      },
    });
  });

  return router;
}

