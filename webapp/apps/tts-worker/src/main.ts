import { QueueEvents, Worker } from 'bullmq';
import { createLogger, loadEnvConfig } from '@reader-suite/utils';

const config = loadEnvConfig();
const logger = createLogger('tts-worker');

const worker = new Worker(
  config.TTS_QUEUE_NAME,
  async (job) => {
    logger.info(`Synthesizing job ${job.id} for ${job.data.chapterId}`);
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { audioUrl: `https://cdn.example.com/${job.id}.mp3` };
  },
  {
    connection: { url: config.REDIS_URL },
    concurrency: config.WORKER_CONCURRENCY,
  }
);

const events = new QueueEvents(config.TTS_QUEUE_NAME, {
  connection: { url: config.REDIS_URL },
});

events.on('completed', ({ jobId }) => logger.info(`Job ${jobId} completed`));
events.on('failed', ({ jobId, failedReason }) =>
  logger.error(`Job ${jobId} failed: ${failedReason}`)
);

process.on('SIGINT', async () => {
  await Promise.all([worker.close(), events.close()]);
  logger.info('Gracefully stopped worker');
  process.exit(0);
});
