import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createErrorResponse, createSuccessResponse } from '@reader-suite/api-contracts';
import type { NovelbinService } from '../services/novelbin.service';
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

export const buildBooksRouter = (service: NovelbinService) => {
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

  return router;
};
