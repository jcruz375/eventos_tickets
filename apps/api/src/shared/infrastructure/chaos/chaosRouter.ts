import express, { type Request, type Response, type Router } from 'express';
import {
  getChaosConfig,
  resetChaosConfig,
  updateChaosConfig,
} from '@/shared/infrastructure/chaos/chaosStore.js';

export function createChaosRouter(): Router {
  const router = express.Router();
  router.use(express.json());

  router.get('/config', (_req: Request, res: Response): void => {
    res.status(200).json(getChaosConfig());
  });

  router.post('/config', (req: Request, res: Response): void => {
    const updated = updateChaosConfig(req.body ?? {});
    res.status(200).json(updated);
  });

  router.post('/reset', (_req: Request, res: Response): void => {
    res.status(200).json(resetChaosConfig());
  });

  return router;
}
