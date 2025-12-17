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
    const ingestion = {
      findBySlug: vi.fn(async () => ({
        slug: 'hero-slug',
        novelbinUrl: 'https://novelbin.test/hero-slug',
        title: 'Hero Title',
        author: 'Test Author',
        coverImage: 'https://novelbin.test/img.jpg',
        synopsis: 'Epic adventure',
        tags: ['adventure'],
        ratingScore: 8.7,
        ratingVotes: 120,
        ratingScale: 10,
        chapters: [
          {
            chapterId: 'chapter-1',
            title: 'Chapter 1',
            url: 'https://novelbin.test/chapter-1',
            order: 1,
            wordCount: 3000,
            releasedAt: new Date().toISOString(),
          },
        ],
        ingestionStatus: 'ready',
        ingestedAt: new Date(),
        expiresAt: new Date(Date.now() + 5_000),
        updatedAt: new Date(),
        chaptersCount: 100,
        status: 'Ongoing',
      })),
      findChapters: vi.fn(async () => ({
        chapters: [
          {
            chapterId: 'chapter-1',
            title: 'Chapter 1',
            url: 'https://novelbin.test/chapter-1',
            order: 1,
            wordCount: 3000,
            releasedAt: new Date().toISOString(),
          },
        ],
        ingestionStatus: 'ready',
        expiresAt: new Date(Date.now() + 3_000),
      })),
      enqueue: vi.fn(async () => undefined),
    };
    const chapterService = {
      findChapter: vi.fn(async () => ({
        chapterId: 'chapter-1',
        title: 'Chapter 1',
        contentHtml: '<p>content</p>',
        contentText: 'content',
        wordCount: 7,
        estimatedReadingTime: 1,
        ingestionStatus: 'ready',
        bookSlug: 'hero-slug',
        prevChapterId: null,
        nextChapterId: 'chapter-2',
        ingestedAt: new Date(),
      })),
      enqueue: vi.fn(async () => undefined),
    };
    const app = express();
    app.use('/books', buildBooksRouter(service as any, ingestion as any, chapterService as any));
    return { app, service, ingestion, chapterService };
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

  it('includes cache metadata in search responses', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/books/search').query({ query: 'Hero', limit: 1 });

    expect(res.body.meta.cacheStatus).toBe('hit');
    expect(res.body.meta.cachedAt).toBeDefined();
    expect(res.body.meta.cacheExpiresAt).toBeDefined();
    expect(res.body.meta.revalidateAfter).toBeDefined();
  });

  it('returns cached book detail when ingestion exists', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/books/hero-slug');
    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe('hero-slug');
    expect(res.body.meta.ingestionStatus).toBe('ready');
  });

  it('returns chapter listing payload', async () => {
    const { app } = buildApp();
    const res = await request(app).get('/books/hero-slug/chapters');
    expect(res.status).toBe(200);
    expect(res.body.data.chapters).toHaveLength(1);
  });

  it('returns chapter content response', async () => {
    const { app, chapterService } = buildApp();
    const res = await request(app).get('/books/hero-slug/chapters/chapter-1');
    expect(res.status).toBe(200);
    expect(res.body.data.contentHtml).toContain('content');
    expect(chapterService.findChapter).toHaveBeenCalledWith('chapter-1');
  });
});
