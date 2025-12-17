import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createErrorResponse, createSuccessResponse, type BookDetail, type ChapterSummary, type ChapterDetail } from '@reader-suite/api-contracts';
import type { NovelbinService } from '../services/novelbin.service';
import type { BookIngestionService } from '../services/book-ingestion.service';
import type { ChapterIngestionService } from '../services/chapter-ingestion.service';
import { logger } from '../logger';

const searchSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, 'Query must be at least 2 characters')
    .max(64, 'Query cannot exceed 64 characters'),
  page: z.coerce.number().int().min(1).max(20).default(1),
  limit: z.coerce.number().int().min(1).max(12).optional(),
});

const slugSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, 'Slug must be at least 2 characters')
    .max(128, 'Slug cannot exceed 128 characters')
    .regex(/^[a-z0-9-]+$/i, 'Slug may only contain alphanumeric characters and hyphens'),
});

const chapterSchema = slugSchema.extend({
  chapterId: z
    .string()
    .trim()
    .min(2, 'Chapter id must be at least 2 characters')
    .max(128, 'Chapter id cannot exceed 128 characters'),
});

export const buildBooksRouter = (
  service: NovelbinService,
  ingestion: BookIngestionService,
  chapterIngestion: ChapterIngestionService
) => {
  const router = Router();

  router.get('/search', async (req, res) => {
    const correlationId = (req.headers['x-request-id'] as string) ?? randomUUID();
    const parsed = searchSchema.safeParse(req.query);

    if (!parsed.success) {
      logger.warn('Invalid search request received', {
        correlationId,
        issues: parsed.error.issues,
      });
      res
        .status(400)
        .json(
          createErrorResponse('INVALID_QUERY', 'Search query is invalid', {
            correlationId,
            issues: parsed.error.flatten(),
          })
        );
      return;
    }

    try {
      const { query, page, limit } = parsed.data;
      const result = await service.search({ query, page, limit, correlationId });
      res.json(
        createSuccessResponse(result.response, {
          correlationId,
          cacheStatus: result.cacheState.status,
          cachedAt: result.cacheState.cachedAt,
          cacheExpiresAt: result.cacheState.expiresAt,
          revalidateAfter: result.cacheState.revalidateAfter,
        })
      );
    } catch (error) {
      logger.error('NovelBin search failed', { correlationId, error });
      res
        .status(502)
        .json(
          createErrorResponse('NOVELBIN_SEARCH_FAILED', 'Unable to fetch NovelBin titles right now', {
            correlationId,
          })
        );
    }
  });

  router.get('/:slug', async (req, res) => {
    const correlationId = (req.headers['x-request-id'] as string) ?? randomUUID();
    const parsed = slugSchema.safeParse(req.params);

    if (!parsed.success) {
      res
        .status(400)
        .json(
          createErrorResponse('INVALID_SLUG', 'Book slug is invalid', {
            correlationId,
            issues: parsed.error.flatten(),
          })
        );
      return;
    }

    const slug = parsed.data.slug;
    try {
      let doc = await ingestion.findBySlug(slug);
      const isStale = doc?.expiresAt ? doc.expiresAt.getTime() < Date.now() : true;
      if (!doc || isStale) {
        ingestion.enqueue(slug, correlationId).catch((error) => {
          logger.error('Failed to enqueue ingestion job', { correlationId, slug, error });
        });
      }

      if (!doc) {
        res
          .status(202)
          .json(
            createSuccessResponse(
              { slug },
              {
                correlationId,
                ingestionStatus: 'queued',
              }
            )
          );
        return;
      }

      const payload = mapToBookDetail(doc);
      res.json(
        createSuccessResponse(payload, {
          correlationId,
          ingestionStatus: doc.ingestionStatus,
          isStale,
          cachedAt: doc.ingestedAt ?? doc.updatedAt,
          expiresAt: doc.expiresAt,
        })
      );
    } catch (error) {
      logger.error('Failed to load book detail', { correlationId, slug, error });
      res
        .status(502)
        .json(
          createErrorResponse('BOOK_DETAIL_FAILED', 'Unable to load book details right now', {
            correlationId,
          })
        );
    }
  });

  router.get('/:slug/chapters', async (req, res) => {
    const correlationId = (req.headers['x-request-id'] as string) ?? randomUUID();
    const parsed = slugSchema.safeParse(req.params);

    if (!parsed.success) {
      res
        .status(400)
        .json(
          createErrorResponse('INVALID_SLUG', 'Book slug is invalid', {
            correlationId,
            issues: parsed.error.flatten(),
          })
        );
      return;
    }

    const slug = parsed.data.slug;
    try {
      let doc = await ingestion.findChapters(slug);
      const expiresAt = doc?.expiresAt ? new Date(doc.expiresAt) : null;
      const isStale = expiresAt ? expiresAt.getTime() < Date.now() : true;
      if (!doc || isStale) {
        ingestion.enqueue(slug, correlationId).catch((error) => {
          logger.error('Failed to enqueue ingestion job for chapters', { correlationId, slug, error });
        });
      }

      if (!doc) {
        res
          .status(202)
          .json(
            createSuccessResponse(
              { slug, chapters: [] },
              {
                correlationId,
                ingestionStatus: 'queued',
              }
            )
          );
        return;
      }

      res.json(
        createSuccessResponse(
          {
            slug,
            chapters: (doc.chapters ?? []).map(mapChapter),
          },
          {
            correlationId,
            ingestionStatus: doc.ingestionStatus,
            isStale,
            expiresAt,
          }
        )
      );
    } catch (error) {
      logger.error('Failed to load chapter list', { correlationId, slug, error });
      res
        .status(502)
        .json(
          createErrorResponse('CHAPTER_LIST_FAILED', 'Unable to load chapters right now', {
            correlationId,
          })
        );
    }
  });

  router.get('/:slug/chapters/:chapterId', async (req, res) => {
    const correlationId = (req.headers['x-request-id'] as string) ?? randomUUID();
    const parsed = chapterSchema.safeParse({ slug: req.params.slug, chapterId: req.params.chapterId });

    if (!parsed.success) {
      res
        .status(400)
        .json(
          createErrorResponse('INVALID_CHAPTER_REQUEST', 'Chapter parameters are invalid', {
            correlationId,
            issues: parsed.error.flatten(),
          })
        );
      return;
    }

    const { slug, chapterId } = parsed.data;
    try {
      let chapterDoc = await chapterIngestion.findChapter(chapterId);
      const isStale = chapterDoc?.expiresAt ? new Date(chapterDoc.expiresAt).getTime() < Date.now() : true;

      if (!chapterDoc || isStale) {
        chapterIngestion.enqueue(slug, chapterId, correlationId).catch((error) => {
          logger.error('Failed to enqueue chapter ingestion job', { slug, chapterId, correlationId, error });
        });
      }

      if (!chapterDoc) {
        res
          .status(202)
          .json(
            createSuccessResponse(
              { chapterId },
              {
                correlationId,
                ingestionStatus: 'queued',
              }
            )
          );
        return;
      }

      const payload = mapChapterDetail(chapterDoc);
      res.json(
        createSuccessResponse(payload, {
          correlationId,
          ingestionStatus: chapterDoc.ingestionStatus,
          isStale,
          cachedAt: chapterDoc.ingestedAt ?? chapterDoc.updatedAt,
          expiresAt: chapterDoc.expiresAt,
        })
      );
    } catch (error) {
      logger.error('Failed to load chapter content', { slug, chapterId, correlationId, error });
      res
        .status(502)
        .json(
          createErrorResponse('CHAPTER_CONTENT_FAILED', 'Unable to load chapter content right now', {
            correlationId,
          })
        );
    }
  });

  return router;
};

const mapToBookDetail = (doc: any): BookDetail => {
  const rating = {
    score: doc.ratingScore ?? null,
    votes: doc.ratingVotes ?? null,
    scale: doc.ratingScale ?? 10,
  };
  const latestChapter =
    doc.chapters && doc.chapters.length
      ? {
          title: doc.chapters[0].title,
          url: doc.chapters[0].url,
        }
      : null;

  return {
    id: doc.slug,
    slug: doc.slug,
    title: doc.title,
    author: doc.author,
    coverImage: doc.coverImage,
    synopsis: doc.synopsis,
    tags: doc.tags ?? [],
    rating,
    latestChapter,
    sourceUrl: doc.novelbinUrl,
    lastSyncedAt: (doc.ingestedAt ?? doc.updatedAt ?? new Date()).toISOString(),
    chapters: (doc.chapters ?? []).map(mapChapter),
    canonicalSource: doc.novelbinUrl,
    status: doc.status ?? null,
    chaptersCount: doc.chaptersCount ?? doc.chapters?.length ?? null,
  };
};

const mapChapter = (chapter: any): ChapterSummary => ({
  id: chapter.chapterId,
  title: chapter.title,
  order: chapter.order ?? 0,
  wordCount: chapter.wordCount ?? 0,
  releasedAt: chapter.releasedAt ? new Date(chapter.releasedAt).toISOString() : new Date().toISOString(),
  url: chapter.url,
});

const mapChapterDetail = (doc: any): ChapterDetail => ({
  id: doc.chapterId,
  order: doc.order ?? 0,
  title: doc.title,
  wordCount: doc.wordCount ?? 0,
  releasedAt: doc.releaseDate ? new Date(doc.releaseDate).toISOString() : new Date().toISOString(),
  url: doc.url ?? '',
  bookSlug: doc.bookSlug,
  contentHtml: doc.contentHtml,
  contentText: doc.contentText,
  estimatedReadingTime: doc.estimatedReadingTime,
  prevChapterId: doc.prevChapterId ?? null,
  nextChapterId: doc.nextChapterId ?? null,
});
