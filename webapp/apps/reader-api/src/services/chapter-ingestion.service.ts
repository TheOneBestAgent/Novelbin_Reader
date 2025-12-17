import type { Redis } from 'ioredis';
import { Queue, Worker, type Job } from 'bullmq';
import { randomUUID } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';
import { ChapterContentModel } from '../models/chapter-content.model';
import { logger } from '../logger';
import type { NovelbinService } from './novelbin.service';
import type { AppEnv } from '../config/env';

export type ChapterIngestionJob = {
  slug: string;
  chapterId: string;
  correlationId: string;
};

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'figure', 'figcaption']),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ['src', 'alt', 'title', 'loading'],
    a: ['href', 'title', 'target', 'rel'],
  },
  allowedSchemes: ['data', 'http', 'https'],
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer', target: '_blank' }),
  },
};

export class ChapterIngestionService {
  private readonly queue: Queue<ChapterIngestionJob>;
  private readonly redis: Redis;
  private readonly ttlMs: number;

  constructor(
    private readonly env: AppEnv,
    private readonly deps: {
      redis: Redis;
      novelbin: NovelbinService;
    }
  ) {
    this.redis = deps.redis;
    this.ttlMs = env.CHAPTER_CACHE_TTL_MS ?? 30 * 60 * 1000;
    this.queue = new Queue<ChapterIngestionJob>('chapters.fetchContent', {
      connection: { url: env.REDIS_URL },
    });

    const workerConcurrency = env.CHAPTER_FETCH_CONCURRENCY ?? 1;
    new Worker<ChapterIngestionJob>(
      'chapters.fetchContent',
      async (job) => this.processJob(job, deps.novelbin),
      {
        connection: { url: env.REDIS_URL },
        concurrency: workerConcurrency,
      }
    ).on('failed', (job, error) => {
      logger.error('Chapter ingestion job failed', { jobId: job?.id, error });
    });
  }

  async enqueue(slug: string, chapterId: string, correlationId = randomUUID()) {
    const lockKey = `chapters:lock:${chapterId}`;
    const lock = await this.redis.set(lockKey, correlationId, 'NX', 'PX', this.ttlMs);
    if (!lock) {
      return;
    }
    await ChapterContentModel.findOneAndUpdate(
      { chapterId },
      { ingestionStatus: 'queued', ingestionAttempts: 0, bookSlug: slug, title: chapterId },
      { upsert: true }
    );
    await this.queue.add(
      'fetch-chapter',
      { slug, chapterId, correlationId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 500 },
        removeOnComplete: true,
      }
    );
  }

  async findChapter(chapterId: string) {
    const cacheKey = this.buildCacheKey(chapterId);
    const cached = await this.readCache(cacheKey);
    if (cached) {
      return cached;
    }
    const doc = await ChapterContentModel.findOne({ chapterId }).lean();
    if (doc) {
      await this.writeCache(cacheKey, doc);
    }
    return doc;
  }

  private async processJob(job: Job<ChapterIngestionJob>, novelbin: NovelbinService) {
    const { slug, chapterId, correlationId } = job.data;
    logger.info('Fetching chapter content', { slug, chapterId, correlationId, jobId: job.id });
    await ChapterContentModel.findOneAndUpdate(
      { chapterId },
      { ingestionStatus: 'fetching', $inc: { ingestionAttempts: 1 } }
    );

    try {
      const chapter = await novelbin.fetchChapterContent({ slug, chapterId, correlationId });
      const sanitizedHtml = sanitizeHtml(chapter.contentHtml ?? '', SANITIZE_OPTIONS);
      const plainText = chapter.contentText ?? sanitizeHtml(sanitizedHtml, { allowedTags: [] });
      const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
      const estimatedReadingTime = Math.max(1, Math.round(wordCount / 200));
      const expiresAt = new Date(Date.now() + this.ttlMs);

      await ChapterContentModel.findOneAndUpdate(
        { chapterId },
        {
          chapterId,
          bookSlug: slug,
          title: chapter.title,
          contentHtml: sanitizedHtml,
          contentText: plainText,
          wordCount,
          estimatedReadingTime,
          prevChapterId: chapter.prevChapterId ?? null,
          nextChapterId: chapter.nextChapterId ?? null,
          releaseDate: chapter.releaseDate ? new Date(chapter.releaseDate) : null,
          ingestionStatus: 'ready',
          ingestedAt: new Date(),
          expiresAt,
          lastError: null,
        },
        { upsert: true }
      );

      const doc = await ChapterContentModel.findOne({ chapterId }).lean();
      if (doc) {
        await this.writeCache(this.buildCacheKey(chapterId), doc);
      }

      logger.info('Chapter ingestion complete', { slug, chapterId, correlationId, jobId: job.id });
    } catch (error) {
      logger.error('Chapter ingestion failed', { slug, chapterId, correlationId, error });
      await ChapterContentModel.findOneAndUpdate(
        { chapterId },
        { ingestionStatus: 'error', lastError: error instanceof Error ? error.message : 'Unknown error' }
      );
      throw error;
    } finally {
      await this.redis.del(`chapters:lock:${chapterId}`);
    }
  }

  private buildCacheKey(chapterId: string) {
    return `chapters:${chapterId}`;
  }

  private async readCache<T>(key: string): Promise<T | null> {
    try {
      const cached = await this.redis.get(key);
      return cached ? (JSON.parse(cached) as T) : null;
    } catch (error) {
      logger.warn('Failed to read chapter cache', { key, error });
      return null;
    }
  }

  private async writeCache(key: string, value: unknown) {
    try {
      await this.redis.set(key, JSON.stringify(value), 'PX', this.ttlMs);
    } catch (error) {
      logger.warn('Failed to write chapter cache', { key, error });
    }
  }
}
