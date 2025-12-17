import { Router } from 'express';
import { buildTtsJobPayload, TtsQueue } from '../services/tts-queue';

export const buildTtsRouter = (queue: TtsQueue) => {
  const router = Router();

  router.post('/jobs', async (req, res) => {
    const payload = buildTtsJobPayload(req.body);
    if ('success' in payload && payload.success === false) {
      res.status(400).json(payload);
      return;
    }
    const response = await queue.enqueue(payload);
    res.status(202).json(response);
  });

  return router;
};
