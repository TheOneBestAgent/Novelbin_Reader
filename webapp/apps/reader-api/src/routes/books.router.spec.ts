import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { buildBookSearchResponse } from '@reader-suite/api-contracts';
import { buildBooksRouter } from './books.router';

const mockSearchPayload = buildBookSearchResponse('hero', 1);

describe('books router', () => {
  const buildApp = () => {
    const service = {
      search: vi.fn(async () => ({
        response: mockSearchPayload,
        cacheState: {
          status: 'hit' as const,
          cachedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 1_000).toISOString(),
          revalidateAfter: new Date(Date.now() + 2_000).toISOString(),
        },
      })),
    };
    const app = express();
    app.use('/books', buildBooksRouter(service as any));
    return { app, service };
  };

  it('validates the incoming query', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/books/search');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns search results with metadata when query is valid', async () => {
    const { app, service } = buildApp();
    const res = await request(app).get('/books/search').query({ query: 'Hero', limit: 1 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.results).toHaveLength(1);
    expect(res.body.meta.correlationId).toBeDefined();
    expect(service.search).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'Hero', page: 1, limit: 1 })
    );
  });
});
