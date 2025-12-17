import axios, { AxiosInstance } from 'axios';
import { load, type Cheerio, type CheerioAPI } from 'cheerio';
import Redis from 'ioredis';
import { performance } from 'node:perf_hooks';
import { logger } from '../logger';
import type { AppEnv } from '../config/env';
import type {
  BookDetail,
  BookSearchResponse,
  BookSummary,
  ChapterSummary,
} from '@reader-suite/api-contracts';

type HttpClient = Pick<AxiosInstance, 'get'>;
type RedisClient = Pick<Redis, 'get' | 'set'>;

type SearchParams = {
  query: string;
  page?: number;
  limit?: number;
  correlationId: string;
};

type CacheEntry = {
  payload: BookSearchResponse;
  cachedAt: string;
  expiresAt: string;
  revalidateAfter: string;
};

type CacheState = CacheEntry & {
  status: 'hit' | 'miss' | 'stale';
};

type SearchResult = {
  response: BookSearchResponse;
  cacheState: CacheState;
};

type ListingItem = {
  slug: string;
  title: string;
  author: string;
  coverImage: string;
  latestChapter: {
    title: string;
    url: string;
  } | null;
  sourceUrl: string;
};

const MAX_LIMIT = 12;
const RETRY_DELAYS = [200, 400, 600]; // Reduced to stay within 2s total
const DETAIL_RETRY_DELAYS = [500, 1000, 2000];

export class NovelbinService {
  private readonly http: HttpClient;
  private readonly redis: RedisClient;
  private readonly ttlMs: number;
  private readonly revalidateMs: number;
  private readonly cacheWindowMs: number;
  private readonly defaultPageSize: number;

  constructor(private readonly config: AppEnv, deps?: { http?: HttpClient; redis?: RedisClient }) {
    this.http =
      deps?.http ??
      axios.create({
        baseURL: config.NOVELBIN_BASE_URL,
        timeout: config.NOVELBIN_REQUEST_TIMEOUT_MS,
        headers: {
          'user-agent': config.NOVELBIN_USER_AGENT,
        },
      });
    this.redis = deps?.redis ?? new Redis(config.REDIS_URL, { lazyConnect: true });
    this.ttlMs = config.NOVELBIN_CACHE_TTL_MS;
    this.revalidateMs = config.NOVELBIN_CACHE_SWR_MS;
    this.cacheWindowMs = this.ttlMs + this.revalidateMs;
    this.defaultPageSize = config.NOVELBIN_SEARCH_PAGE_SIZE;
  }

  async search(params: SearchParams): Promise<SearchResult> {
    const safeQuery = this.cleanQuery(params.query);
    const normalizedCacheKey = this.normalizeQuery(params.query);
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = Math.min(Math.max(params.limit ?? this.defaultPageSize, 1), MAX_LIMIT);
    const cacheKey = this.buildCacheKey(normalizedCacheKey, page, limit);

    const cached = await this.readCache(cacheKey);
    if (cached) {
      const cacheAge = Date.now() - new Date(cached.cachedAt).getTime();
      if (cacheAge < this.ttlMs) {
        this.emitMetrics(params.correlationId, safeQuery, page, cached.payload.results.length, 'hit');
        return {
          response: cached.payload,
          cacheState: { ...cached, status: 'hit' },
        };
      }

      if (cacheAge < this.cacheWindowMs) {
        this.revalidate(cacheKey, { query: safeQuery, page, limit, correlationId: params.correlationId }).catch(
          (error) => {
            logger.warn('Failed to revalidate NovelBin cache', { correlationId: params.correlationId, error });
          }
        );
        this.emitMetrics(params.correlationId, safeQuery, page, cached.payload.results.length, 'stale');
        return {
          response: cached.payload,
          cacheState: { ...cached, status: 'stale' },
        };
      }
    }

    const fresh = await this.fetchAndCache(cacheKey, {
      query: safeQuery,
      page,
      limit,
      correlationId: params.correlationId,
    });
    this.emitMetrics(params.correlationId, safeQuery, page, fresh.response.results.length, 'miss');
    return fresh;
  }

  async fetchBookDetail(params: { slug: string; correlationId: string }): Promise<BookDetail & { status: string | null; chaptersCount: number | null }> {
    const { data: detailHtml } = await this.requestWithRetry<string>(
      () => this.http.get(`/novel-book/${params.slug}`),
      params.correlationId,
      'detail'
    );
    return this.parseDetail(detailHtml, params.slug);
  }

  async fetchChapters(params: { slug: string; correlationId: string }): Promise<ChapterSummary[]> {
    const { data } = await this.requestWithRetry<string>(
      () => this.http.get(`/novel-book/${params.slug}`),
      params.correlationId,
      'chapters'
    );
    return this.parseChapters(data, params.slug);
  }

  async fetchChapterContent(params: { slug: string; chapterId: string; correlationId: string }) {
    const chapterPath = params.chapterId.startsWith('http')
      ? params.chapterId
      : `/novel-book/${params.slug}/${params.chapterId}`;
    const { data } = await this.requestWithRetry<string>(
      () => this.http.get(chapterPath),
      params.correlationId,
      'chapter-content'
    );
    return this.parseChapterContent(data, params.slug, params.chapterId);
  }

  private async fetchAndCache(cacheKey: string, params: Required<Omit<SearchParams, 'limit'>> & { limit: number }) {
    const payload = await this.fetchPayload(params);
    const cacheEntry = await this.writeCache(cacheKey, payload);
    return {
      response: payload,
      cacheState: { ...cacheEntry, status: 'miss' as const },
    };
  }

  private async fetchPayload(params: { query: string; page: number; limit: number; correlationId: string }) {
    const searchPath = '/search';
    const start = performance.now();
    const { data: searchHtml } = await this.requestWithRetry<string>(
      () =>
        this.http.get(searchPath, {
          params: { keyword: params.query, page: params.page },
        }),
      params.correlationId,
      'search'
    );

    const listing = this.parseListing(searchHtml, params.limit);
    const detailPayloads = await Promise.all(
      listing.items.map(async (item) => {
        const detailHtml = await this.requestWithRetry<string>(
          () => this.http.get(`/novel-book/${item.slug}`),
          params.correlationId,
          'detail'
        );
        return this.buildSummary(item, detailHtml.data);
      })
    );

    const duration = Math.round(performance.now() - start);
    logger.info('NovelBin search processed', {
      correlationId: params.correlationId,
      durationMs: duration,
      query: params.query,
      count: detailPayloads.length,
    });

    const response: BookSearchResponse = {
      query: params.query,
      page: params.page,
      pageSize: params.limit,
      totalPages: listing.totalPages,
      totalResults: listing.totalResults,
      results: detailPayloads,
      fetchedAt: new Date().toISOString(),
    };

    return response;
  }

  private parseListing(html: string, limit: number): { items: ListingItem[]; totalPages: number; totalResults: number | null } {
    const $ = load(html);
    const container = $('.list.list-novel').first();
    const rows = container.find('> .row');
    const items: ListingItem[] = [];

    rows.each((_, row) => {
      if (items.length >= limit) {
        return false;
      }
      const titleLink = $(row).find('h3.novel-title a').first();
      if (!titleLink.length) {
        return;
      }
      const slug = this.extractSlug(titleLink.attr('href') ?? '');
      if (!slug) {
        return;
      }
      const authorText = $(row).find('.author').text().replace(/\s+/g, ' ').trim();
      const coverSrc =
        $(row).find('img.cover').attr('data-src') ?? $(row).find('img.cover').attr('src') ?? '';
      const latestAnchor = $(row).find('.text-info a').first();
      const latestChapterTitle = latestAnchor.find('.chapter-title').text().replace(/\s+/g, ' ').trim();
      const latestChapterUrl = latestAnchor.attr('href')
        ? new URL(latestAnchor.attr('href')!, this.config.NOVELBIN_BASE_URL).toString()
        : null;
      items.push({
        slug,
        title: titleLink.attr('title') ?? titleLink.text().trim(),
        author: authorText || 'Unknown Author',
        coverImage: coverSrc ? new URL(coverSrc, this.config.NOVELBIN_BASE_URL).toString() : '',
        latestChapter: latestChapterUrl && latestChapterTitle
          ? { title: latestChapterTitle, url: latestChapterUrl }
          : null,
        sourceUrl: new URL(`/novel-book/${slug}`, this.config.NOVELBIN_BASE_URL).toString(),
      });
    });

    const pagination = $('.pagination').first();
    const totalPages = this.extractTotalPages($, pagination);
    const totalResults = this.extractTotalResults($, pagination);

    return { items, totalPages, totalResults };
  }

  private buildSummary(listing: ListingItem, detailHtml: string): BookSummary {
    const $ = load(detailHtml);
    const description = $('#tab-description .desc-text').text().replace(/\s+/g, ' ').trim();
    const genres = $('ul.info li')
      .filter((_, li) => $(li).find('h3').text().toLowerCase().includes('genre'))
      .find('a')
      .map((_, anchor) => $(anchor).text().trim())
      .get()
      .filter(Boolean);
    const ratingScore = this.parseNumber($('#rateVal').attr('value'));
    const ratingVotes = this.parseNumber($('.rate-info span[itemprop="reviewCount"]').text());
    const latestChapterDetail = $('.l-chapter .chapter-title').first().text().replace(/\s+/g, ' ').trim();
    const latestChapterUrl = $('.l-chapter a.chapter-title').first().attr('href');
    const coverFallback = $('.books img').first().attr('data-src') ?? $('.books img').first().attr('src');
    const title = $('.desc h3.title').first().text().trim() || listing.title;

    return {
      id: listing.slug,
      slug: listing.slug,
      title,
      author: listing.author,
      coverImage: coverFallback || listing.coverImage,
      synopsis: description || `Latest from ${listing.author}`,
      tags: genres,
      rating: {
        score: ratingScore,
        votes: ratingVotes,
        scale: 10,
      },
      latestChapter:
        listing.latestChapter ??
        (latestChapterDetail && latestChapterUrl
          ? {
              title: latestChapterDetail,
              url: new URL(latestChapterUrl, this.config.NOVELBIN_BASE_URL).toString(),
            }
          : null),
      sourceUrl: listing.sourceUrl,
      lastSyncedAt: new Date().toISOString(),
    };
  }

  private async requestWithRetry<T>(
    fn: () => Promise<{ data: T }>,
    correlationId: string,
    stage: 'search' | 'detail' | 'chapters'
  ): Promise<{ data: T }> {
    const delays = stage === 'search' ? RETRY_DELAYS : DETAIL_RETRY_DELAYS;
    for (let attempt = 0; attempt < delays.length; attempt++) {
      try {
        if (attempt > 0) {
          logger.warn('Retrying NovelBin request', { correlationId, stage, attempt });
        }
        return await fn();
      } catch (error) {
        if (attempt === RETRY_DELAYS.length - 1) {
          logger.error('NovelBin request failed after retries', { correlationId, stage, attempt, error });
          throw error;
        }
        logger.warn('NovelBin request failed, will retry', { correlationId, stage, attempt, error });
        await this.sleep(delays[attempt]);
      }
    }
    throw new Error('Unexpected retry exhaustion');
  }

  private parseDetail(html: string, slug: string): BookDetail & { status: string | null; chaptersCount: number | null } {
    const $ = load(html);
    const listing: ListingItem = {
      slug,
      title: $('.desc h3.title').first().text().trim() || slug,
      author: $('.author-content a').first().text().trim() || 'Unknown Author',
      coverImage: $('.books img').attr('data-src') ?? $('.books img').attr('src') ?? '',
      latestChapter: null,
      sourceUrl: new URL(`/novel-book/${slug}`, this.config.NOVELBIN_BASE_URL).toString(),
    };
    const summary = this.buildSummary(listing, html);
    const statusRow = $('ul.info li')
      .filter((_, li) => $(li).find('h3').text().toLowerCase().includes('status'))
      .first()
      .find('.info-value')
      .text()
      .trim();
    const chapterCount = Number(
      $('ul.info li')
        .filter((_, li) => $(li).find('h3').text().toLowerCase().includes('chapter'))
        .find('.info-value span')
        .first()
        .text()
        .replace(/[^\d]/g, '')
    );
    const lastUpdatedText = $('ul.info li')
      .filter((_, li) => $(li).find('h3').text().toLowerCase().includes('updated'))
      .find('.info-value')
      .text()
      .trim();
    const lastUpdated = lastUpdatedText ? new Date(lastUpdatedText) : null;

    return {
      ...summary,
      synopsis: summary.synopsis,
      chapters: [],
      canonicalSource: summary.sourceUrl,
      status: statusRow || null,
      chaptersCount: Number.isNaN(chapterCount) ? null : chapterCount,
      lastSyncedAt: lastUpdated?.toISOString() ?? summary.lastSyncedAt,
    };
  }

  private parseChapters(html: string, slug: string): ChapterSummary[] {
    const $ = load(html);
    const rows = $('.list-chapter ul li a');
    const chapters: ChapterSummary[] = [];
    rows.each((index, element) => {
      const anchor = $(element);
      const title = anchor.text().replace(/\s+/g, ' ').trim();
      if (!title) {
        return;
      }
      const href = anchor.attr('href');
      const url = href ? new URL(href, this.config.NOVELBIN_BASE_URL).toString() : '';
      const id = url.split('/').pop() ?? `${slug}-chapter-${index + 1}`;
      const releaseText = anchor.parent().find('.chapter-time').text().trim();
      chapters.push({
        id,
        title,
        order: index + 1,
        wordCount: 0,
        releasedAt: releaseText ? new Date(releaseText).toISOString() : new Date().toISOString(),
        url,
      });
    });
    return chapters;
  }

  private parseChapterContent(html: string, slug: string, chapterId: string) {
    const $ = load(html);
    const title =
      $('.chapter-title').first().text().trim() ||
      $('.chr-title').first().text().trim() ||
      `Chapter ${chapterId}`;
    const contentHtml =
      $('#chr-content').html() ??
      $('.chapter-content').html() ??
      $('.story-content').html() ??
      '';
    const contentText =
      $('#chr-content').text() ||
      $('.chapter-content').text() ||
      $('.story-content').text() ||
      '';
    const prevHref =
      $('.chr-nav-top a.prev').attr('href') ?? $('.chapter-nav a.prev').attr('href') ?? null;
    const nextHref =
      $('.chr-nav-top a.next').attr('href') ?? $('.chapter-nav a.next').attr('href') ?? null;
    const releaseDate = $('.chapter-meta .time').text().trim();

    return {
      chapterId,
      slug,
      title,
      contentHtml,
      contentText,
      prevChapterId: prevHref ? this.extractChapterFromHref(prevHref) : null,
      nextChapterId: nextHref ? this.extractChapterFromHref(nextHref) : null,
      releaseDate: releaseDate || null,
    };
  }

  private extractChapterFromHref(href: string) {
    try {
      const url = new URL(href, this.config.NOVELBIN_BASE_URL);
      return url.pathname.split('/').pop() ?? '';
    } catch {
      return '';
    }
  }

  private async readCache(key: string): Promise<CacheEntry | null> {
    try {
      const cached = await this.redis.get(key);
      if (!cached) {
        return null;
      }
      return JSON.parse(cached) as CacheEntry;
    } catch (error) {
      logger.warn('Failed to read NovelBin cache', { error });
      return null;
    }
  }

  private async writeCache(key: string, payload: BookSearchResponse): Promise<CacheEntry> {
    const now = new Date();
    const cacheEntry: CacheEntry = {
      payload,
      cachedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + this.ttlMs).toISOString(),
      revalidateAfter: new Date(now.getTime() + this.cacheWindowMs).toISOString(),
    };
    try {
      await this.redis.set(key, JSON.stringify(cacheEntry), 'PX', this.cacheWindowMs);
    } catch (error) {
      logger.warn('Failed to persist NovelBin cache entry', { error });
    }
    return cacheEntry;
  }

  private async revalidate(cacheKey: string, params: { query: string; page: number; limit: number; correlationId: string }) {
    try {
      const payload = await this.fetchPayload(params);
      await this.writeCache(cacheKey, payload);
      logger.info('NovelBin cache revalidated', { correlationId: params.correlationId, query: params.query });
    } catch (error) {
      logger.warn('NovelBin cache revalidation failed', { correlationId: params.correlationId, error });
    }
  }

  private emitMetrics(
    correlationId: string,
    query: string,
    page: number,
    count: number,
    cacheStatus: CacheState['status']
  ) {
    logger.info('NovelBin search metrics', {
      correlationId,
      query,
      page,
      count,
      cacheStatus,
    });
  }

  private buildCacheKey(query: string, page: number, limit: number) {
    return `novelbin:search:${page}:${limit}:${query}`;
  }

  private cleanQuery(input: string) {
    // Enhanced sanitization: preserve meaningful punctuation for uniqueness
    return input.replace(/[^\p{L}\p{N}\s'\-.,!?]/gu, '').replace(/\s+/g, ' ').trim();
  }

  private normalizeQuery(input: string) {
    // Preserve case and punctuation for better cache key uniqueness
    return this.cleanQuery(input);
  }

  private extractSlug(href: string) {
    try {
      const url = new URL(href, this.config.NOVELBIN_BASE_URL);
      const [, slug] = url.pathname.split('/novel-book/');
      return slug?.replace(/\/+$/, '') ?? '';
    } catch {
      return '';
    }
  }

  private extractTotalPages($: CheerioAPI, paginationRoot: Cheerio<import('domhandler/lib/node').Element>) {
    const lastLink = paginationRoot.find('li.last a').attr('href');
    if (lastLink) {
      try {
        const parsed = new URL(lastLink, this.config.NOVELBIN_BASE_URL);
        const page = Number(parsed.searchParams.get('page'));
        if (!Number.isNaN(page) && page > 0) {
          return page;
        }
      } catch {
        return 1;
      }
    }
    const pageNumbers = paginationRoot
      .find('li')
      .map((_, li) => Number($(li).text().trim()))
      .get()
      .filter((value) => !Number.isNaN(value));
    return pageNumbers.length ? Math.max(...pageNumbers) : 1;
  }

  private extractTotalResults($: CheerioAPI, paginationRoot: Cheerio<import('domhandler/lib/node').Element>) {
    // Try to extract total results from pagination text like "Showing 1-12 of 156 results"
    const paginationText = paginationRoot.text().trim();
    const totalMatch = paginationText.match(/of\s+(\d+)\s+results?/i);
    if (totalMatch) {
      const total = Number(totalMatch[1]);
      return Number.isNaN(total) ? null : total;
    }

    // Fallback: try to find result count in page content
    const resultCount = $('.list.list-novel .row').length;
    return resultCount > 0 ? resultCount : null;
  }

  private parseNumber(input?: string | null) {
    if (!input) {
      return null;
    }
    const cleaned = input.replace(/[^\d.]/g, '');
    if (!cleaned) {
      return null;
    }
    const value = Number(cleaned);
    return Number.isNaN(value) ? null : value;
  }

  private sleep(duration: number) {
    return new Promise((resolve) => setTimeout(resolve, duration));
  }
}
