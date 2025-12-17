import { Queue } from 'bullmq';
import { createErrorResponse, createSuccessResponse, type TtsJobRequest } from '@reader-suite/api-contracts';
import type { AppEnv } from '../config/env';
import { logger } from '../logger';

export class TtsQueue {
  private queue: Queue;

  constructor(private readonly config: AppEnv) {
    this.queue = new Queue(config.TTS_QUEUE_NAME, {
      connection: { url: config.REDIS_URL },
    });
  }

  async enqueue(request: TtsJobRequest) {
    const job = await this.queue.add('tts-job', request, {
      removeOnComplete: true,
      attempts: 3,
    });
    logger.info(`Queued TTS job ${job.id} for chapter ${request.chapterId}`);
    return createSuccessResponse({ jobId: job.id });
  }
}

export const buildTtsJobPayload = (body: Partial<TtsJobRequest>) => {
  if (!body.bookId || !body.chapterId) {
    return createErrorResponse('VALIDATION_ERROR', 'bookId and chapterId are required');
  }

  return {
    bookId: body.bookId,
    chapterId: body.chapterId,
    voice: body.voice ?? 'jenny',
    speed: body.speed ?? 1,
    pitch: body.pitch ?? 1,
  };
};
