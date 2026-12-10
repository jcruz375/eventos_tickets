import express, { type Request, type Response, type Router } from 'express';
import {
  getChaosConfig,
  resetChaosConfig,
  updateChaosConfig,
} from '@/shared/infrastructure/chaos/chaosStore.js';
import {
  checkinConflictsTotal,
  outboxPendingCount,
  paymentsTotal,
  virtualQueueAdmissionsTotal,
  virtualQueueDepth,
} from '@/shared/infrastructure/metrics/prometheusMetrics.js';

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

  router.post('/simulate-portfolio', (req: Request, res: Response): void => {
    const eventId =
      typeof req.body?.eventId === 'string'
        ? req.body.eventId
        : '61aa9cbd-7fa3-4c40-bb94-6d5463180c53';

    paymentsTotal.inc({ status: 'PAID' }, 42);
    paymentsTotal.inc({ status: 'FAILED' }, 3);
    virtualQueueDepth.set({ event_id: eventId }, 185);
    virtualQueueAdmissionsTotal.inc({ event_id: eventId }, 120);
    outboxPendingCount.set(4);
    checkinConflictsTotal.inc({ event_id: eventId }, 2);

    res.status(200).json({ simulated: true, eventId });
  });

  return router;
}
