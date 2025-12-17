import type { Redis } from 'ioredis';
import { Queue, Worker, type Job } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { BookIngestionModel, type BookIngestionDocument, type ChapterSnapshot } from '../models/book-ingestion.model';
import { logger } from '../logger';
import type { NovelbinService } from './novelbin.service';
import type { AppEnv } from '../config/env';

export type BookIngestionJob = {
  slug: string;
  correlationId: string;
};

export class BookIngestionService {
  private readonly queue: Queue<BookIngestionJob>;
  private readonly worker: Worker<BookIngestionJob> | null;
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
    this.ttlMs = env.NOVELBIN_CACHE_TTL_MS;
    this.queue = new Queue<BookIngestionJob>('ingestion.fetchBook', {
      connection: { url: env.REDIS_URL },
    });
    this.worker = new Worker<BookIngestionJob>(
      'ingestion.fetchBook',
      async (job) => this.processJob(job, deps.novelbin),
      {
        connection: { url: env.REDIS_URL },
        concurrency: 1,
      }
    );
    this.worker.on('failed', (job, error) => {
      logger.error('Book ingestion job failed', { jobId: job?.id, error });
    });
  }

  async enqueue(slug: string, correlationId = randomUUID()) {
    const lockKey = `ingestion:lock:${slug}`;
    const acquired = await this.redis.set(lockKey, correlationId, 'NX', 'PX', this.ttlMs);
    if (!acquired) {
      logger.debug('Ingestion already running, skipping enqueue', { slug, correlationId });
      return;
    }
    await BookIngestionModel.findOneAndUpdate(
      { slug },
      { ingestionStatus: 'queued', ingestionAttempts: 0 },
      { upsert: true }
    );
    await this.queue.add(
      'fetch-book',
      { slug, correlationId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 500,
        },
        removeOnComplete: true,
        removeOnFail: false,
      }
    );
  }

  async findBySlug(slug: string) {
    const cacheKey = this.buildDetailCacheKey(slug);
    const cached = await this.readCache(cacheKey);
    if (cached) {
      return cached;
    }
    const doc = await BookIngestionModel.findOne({ slug }).lean();
    if (doc) {
      await this.writeCache(cacheKey, doc);
    }
    return doc;
  }

  async findChapters(slug: string) {
    const cacheKey = this.buildChapterCacheKey(slug);
    const cached = await this.readCache(cacheKey);
    if (cached) {
      return cached;
    }
    const doc = await BookIngestionModel.findOne(
      { slug },
      { chapters: 1, ingestionStatus: 1, expiresAt: 1 }
    ).lean();
    if (doc) {
      await this.writeCache(cacheKey, doc);
    }
    return doc;
  }

  private async processJob(job: Job<BookIngestionJob>, novelbin: NovelbinService) {
    const { slug, correlationId } = job.data;
    logger.info('Starting book ingestion', { slug, correlationId, jobId: job.id });
    await BookIngestionModel.findOneAndUpdate(
      { slug },
      { ingestionStatus: 'fetching', $inc: { ingestionAttempts: 1 } },
      { upsert: true }
    );

    try {
      const detail = await novelbin.fetchBookDetail({ slug, correlationId });
      const chapters = await novelbin.fetchChapters({ slug, correlationId });
      const expiresAt = new Date(Date.now() + this.ttlMs);

      const mappedChapters: ChapterSnapshot[] = chapters.map((chapter, index) => ({
        chapterId: chapter.id,
        title: chapter.title,
        url: chapter.url,
        order: chapter.order ?? index + 1,
        wordCount: chapter.wordCount,
        releasedAt: chapter.releasedAt ? new Date(chapter.releasedAt) : null,
      }));

      await BookIngestionModel.findOneAndUpdate(
        { slug },
        {
          slug,
          novelbinUrl: detail.sourceUrl,
          title: detail.title,
          author: detail.author,
          coverImage: detail.coverImage,
          synopsis: detail.synopsis,
          tags: detail.tags,
          genres: detail.tags,
          status: detail.status ?? null,
          chaptersCount: detail.chaptersCount ?? mappedChapters.length,
          lastUpdatedFromSource: detail.lastSyncedAt ? new Date(detail.lastSyncedAt) : null,
          ratingScore: detail.rating?.score ?? null,
          ratingVotes: detail.rating?.votes ?? null,
          ratingScale: detail.rating?.scale ?? 10,
          chapters: mappedChapters,
          ingestionStatus: 'ready',
          ingestedAt: new Date(),
          expiresAt,
          lastError: null,
        },
        { upsert: true, new: true }
      );
      const detailDoc = await BookIngestionModel.findOne({ slug }).lean();
      if (detailDoc) {
        await this.writeCache(this.buildDetailCacheKey(slug), detailDoc);
        await this.writeCache(this.buildChapterCacheKey(slug), {
          chapters: detailDoc.chapters,
          ingestionStatus: detailDoc.ingestionStatus,
          expiresAt: detailDoc.expiresAt,
        });
      }
      logger.info('Book ingestion completed', { slug, correlationId, jobId: job.id });
    } catch (error) {
      logger.error('Book ingestion failed', { slug, correlationId, error });
      await BookIngestionModel.findOneAndUpdate(
        { slug },
        {
          ingestionStatus: 'error',
          lastError: error instanceof Error ? error.message : 'Unknown ingestion error',
        }
      );
      throw error;
    } finally {
      await this.redis.del(`ingestion:lock:${slug}`);
    }
  }

  private buildDetailCacheKey(slug: string) {
    return `novelbin:book-detail:${slug}`;
  }

  private buildChapterCacheKey(slug: string) {
    return `novelbin:book-chapters:${slug}`;
  }

  private async readCache<T>(key: string): Promise<T | null> {
    try {
      const cached = await this.redis.get(key);
      return cached ? (JSON.parse(cached) as T) : null;
    } catch (error) {
      logger.warn('Failed to read ingestion cache', { key, error });
      return null;
    }
  }

  private async writeCache(key: string, value: unknown) {
    try {
      await this.redis.set(key, JSON.stringify(value), 'PX', this.ttlMs);
    } catch (error) {
      logger.warn('Failed to write ingestion cache', { key, error });
    }
  }
}
