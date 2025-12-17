import { describe, expect, it } from 'vitest';
import {
  buildBookSearchResponse,
  createErrorResponse,
  createSuccessResponse,
  mockBookSummary,
  mockChapterSummary,
} from './contracts';

describe('api-contracts', () => {
  it('builds predictable book summaries', () => {
    const summary = mockBookSummary({
      title: 'Custom Novel',
      rating: { score: 9.1, votes: 999, scale: 10 },
    });
    expect(summary.title).toBe('Custom Novel');
    expect(summary.rating.score).toBeCloseTo(9.1);
    expect(summary.tags.length).toBeGreaterThan(0);
    expect(summary.latestChapter?.url).toContain(summary.slug);
  });

  it('creates serializable chapters', () => {
    const chapter = mockChapterSummary({ order: 5, title: 'Pivot' });
    expect(chapter.order).toBe(5);
    expect(chapter.title).toBe('Pivot');
    expect(chapter.wordCount).toBeGreaterThan(0);
  });

  it('builds search responses with hydrated mock data', () => {
    const response = buildBookSearchResponse('alchemy', 2, 1, 2);
    expect(response.query).toBe('alchemy');
    expect(response.results).toHaveLength(2);
    expect(response.pageSize).toBe(2);
    expect(response.totalResults).toBe(2);
  });

  it('wraps success payloads consistently', () => {
    const result = createSuccessResponse({ ok: true }, { cached: true });
    expect(result.success).toBe(true);
    expect(result.meta?.cached).toBe(true);
  });

  it('wraps error payloads consistently', () => {
    const error = createErrorResponse('BOOK_NOT_FOUND', 'Missing book');
    expect(error.success).toBe(false);
    expect(error.error.code).toBe('BOOK_NOT_FOUND');
  });
});
