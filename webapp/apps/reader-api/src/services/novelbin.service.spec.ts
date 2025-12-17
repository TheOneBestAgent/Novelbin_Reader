import { describe, expect, it, vi } from 'vitest';
import { buildBookSearchResponse } from '@reader-suite/api-contracts';
import { NovelbinService } from './novelbin.service';
import type { AppEnv } from '../config/env';

const baseEnv: AppEnv = {
  APP_PORT: 4200,
  API_PORT: 4000,
  UI_PORT: 4173,
  REDIS_URL: 'redis://localhost:6379',
  MONGO_URI: 'mongodb://localhost:27017/test',
  NOVELBIN_BASE_URL: 'https://novelbin.test',
  NOVELBIN_USER_AGENT: 'test-agent',
  NOVELBIN_REQUEST_TIMEOUT_MS: 1000,
  NOVELBIN_CACHE_TTL_MS: 60_000,
  NOVELBIN_CACHE_SWR_MS: 30_000,
  NOVELBIN_SEARCH_PAGE_SIZE: 2,
  EDGE_TTS_VOICE: 'test-voice',
  IPA_DICTIONARY_BUCKET: 's3://bucket',
  JWT_SECRET: 'test-secret',
  TTS_QUEUE_NAME: 'tts',
  WORKER_CONCURRENCY: 1,
};

const SEARCH_HTML = `
<div class="list list-novel">
  <div class="row">
    <div class="col-xs-3">
      <div><img src="/media/covers/hero.jpg" class="cover" alt="Hero Cover"></div>
    </div>
    <div class="col-xs-7">
      <div>
        <h3 class="novel-title"><a href="https://novelbin.test/novel-book/hero-slug" title="Hero Title">Hero Title</a></h3>
        <span class="author"><span class="glyphicon glyphicon-pencil"></span>Test Author</span>
      </div>
    </div>
    <div class="col-xs-2 text-info">
      <div><a href="/novel-book/hero-slug/chapter-101" title="Chapter 101">
        <span class="chr-text chapter-title">Chapter 101</span>
      </a></div>
    </div>
  </div>
</div>
<ul class="pagination">
  <li class="active"><a href="#">1</a></li>
</ul>
`;

const DETAIL_HTML = `
<div class="books"><img data-src="https://novelbin.test/media/hero-large.jpg" /></div>
<div class="desc">
  <h3 class="title">Hero Title</h3>
</div>
<div id="tab-description">
  <div class="desc-text">A brave hero explores new worlds.</div>
</div>
<ul class="info info-meta">
  <li><h3>Genre:</h3><a href="/genre/fantasy">Fantasy</a><a href="/genre/adventure">Adventure</a></li>
</ul>
<div class="rate-info">
  <input type="hidden" id="rateVal" value="8.7" />
  <span itemprop="reviewCount">234</span>
</div>
<div class="l-chapter">
  <a class="chapter-title" href="/novel-book/hero-slug/chapter-102">Chapter 102</a>
</div>
<div class="list-chapter">
  <ul>
    <li><a href="/novel-book/hero-slug/chapter-1"><span class="chapter-time">2024-01-01</span>Chapter 1</a></li>
    <li><a href="/novel-book/hero-slug/chapter-2"><span class="chapter-time">2024-01-02</span>Chapter 2</a></li>
  </ul>
</div>
`;

const CHAPTER_HTML = `
<div class="chapter-title">Chapter 1 - Awakening</div>
<div id="chr-content"><p>Hero wakes up in a new world.</p></div>
<div class="chr-nav-top">
  <a class="prev" href="/novel-book/hero-slug/chapter-0">Prev</a>
  <a class="next" href="/novel-book/hero-slug/chapter-2">Next</a>
</div>
<div class="chapter-meta"><span class="time">2024-01-01</span></div>
`;

const buildHttpMock = (...responses: string[]) => {
  const queue = [...responses];
  return {
    get: vi.fn(async () => {
      const data = queue.shift();
      if (!data) {
        throw new Error('No mock response available');
      }
      return { data };
    }),
  };
};

class MockRedis {
  public store = new Map<string, string>();
  public get = vi.fn(async (key: string) => this.store.get(key) ?? null);
  public set = vi.fn(async (key: string, value: string) => {
    this.store.set(key, value);
    return 'OK';
  });
}

describe('NovelbinService', () => {
  it('fetches and normalizes search results', async () => {
    const redis = new MockRedis();
    const http = buildHttpMock(SEARCH_HTML, DETAIL_HTML);
    const service = new NovelbinService(baseEnv, { http: http as any, redis: redis as any });

    const result = await service.search({ query: 'Hero', correlationId: 'cid-1', limit: 1 });

    expect(result.response.results).toHaveLength(1);
    const book = result.response.results[0];
    expect(book.slug).toBe('hero-slug');
    expect(book.rating.score).toBeCloseTo(8.7);
    expect(result.cacheState.status).toBe('miss');
    expect(redis.set).toHaveBeenCalled();
    expect(http.get).toHaveBeenCalledTimes(2); // search + detail
  });

  it('serves cache hits without refetching', async () => {
    const redis = new MockRedis();
    const http = buildHttpMock(SEARCH_HTML, DETAIL_HTML);
    const service = new NovelbinService(baseEnv, { http: http as any, redis: redis as any });

    await service.search({ query: 'Hero', correlationId: 'cid-2', limit: 1 });
    http.get.mockClear();

    const cached = await service.search({ query: 'Hero', correlationId: 'cid-3', limit: 1 });

    expect(cached.cacheState.status).toBe('hit');
    expect(http.get).not.toHaveBeenCalled();
  });

  it('marks cache as stale and revalidates in the background', async () => {
    const redis = new MockRedis();
    const http = buildHttpMock(SEARCH_HTML, DETAIL_HTML);
    const shortTTL: AppEnv = { ...baseEnv, NOVELBIN_CACHE_TTL_MS: 10, NOVELBIN_CACHE_SWR_MS: 50 };
    const service = new NovelbinService(shortTTL, { http: http as any, redis: redis as any });

    const cachedResponse = buildBookSearchResponse('hero', 1);
    const entry = {
      payload: cachedResponse,
      cachedAt: new Date(Date.now() - 20).toISOString(),
      expiresAt: new Date(Date.now() - 5).toISOString(),
      revalidateAfter: new Date(Date.now() + 30).toISOString(),
    };
    redis.store.set('novelbin:search:1:1:Hero', JSON.stringify(entry));

    const result = await service.search({ query: 'Hero', correlationId: 'cid-4', limit: 1 });
    expect(result.cacheState.status).toBe('stale');

    await new Promise((resolve) => setTimeout(resolve, 25));
    expect(http.get).toHaveBeenCalledTimes(2);
  });

  it('parses book detail metadata with status and chapters count', async () => {
    const redis = new MockRedis();
    const http = buildHttpMock(DETAIL_HTML);
    const service = new NovelbinService(baseEnv, { http: http as any, redis: redis as any });

    const detail = await service.fetchBookDetail({ slug: 'hero-slug', correlationId: 'cid-detail' });

    expect(detail.slug).toBe('hero-slug');
    expect(detail.status).toBeDefined();
    expect(detail.canonicalSource).toContain('hero-slug');
  });

  it('parses chapter listings from detail page', async () => {
    const redis = new MockRedis();
    const http = buildHttpMock(DETAIL_HTML);
    const service = new NovelbinService(baseEnv, { http: http as any, redis: redis as any });

    const chapters = await service.fetchChapters({ slug: 'hero-slug', correlationId: 'cid-chapters' });

    expect(chapters.length).toBeGreaterThan(0);
    expect(chapters[0].title).toContain('Chapter');
  });

  it('fetches chapter content with prev/next metadata', async () => {
    const redis = new MockRedis();
    const http = buildHttpMock(CHAPTER_HTML);
    const service = new NovelbinService(baseEnv, { http: http as any, redis: redis as any });

    const chapter = await service.fetchChapterContent({
      slug: 'hero-slug',
      chapterId: 'chapter-1',
      correlationId: 'cid-content',
    });

    expect(chapter.title).toContain('Chapter 1');
    expect(chapter.contentHtml).toContain('<p>');
    expect(chapter.prevChapterId).toBe('chapter-0');
    expect(chapter.nextChapterId).toBe('chapter-2');
  });
});
