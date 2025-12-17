import { Router } from 'express';
import { toHealthCheck } from '@reader-suite/utils';
import type { AppEnv } from '../config/env';

export const buildHealthRouter = (env: AppEnv) => {
  const router = Router();
  router.get('/', (_req, res) => {
    res.json({
      version: '1.0.0',
      env: {
        apiPort: env.API_PORT,
        workerConcurrency: env.WORKER_CONCURRENCY,
      },
      checks: [
        toHealthCheck('api', true, 'Express 5 + Nx workspace'),
        toHealthCheck('redis', Boolean(env.REDIS_URL)),
      ],
    });
  });
  return router;
};
