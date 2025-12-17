import { randomUUID } from 'node:crypto';

export type VoiceProfile = 'alloy' | 'jenny' | 'puck';

export interface ReadingPreference {
  theme: 'night' | 'day' | 'sepia';
  fontScale: number;
  ipaOverlayEnabled: boolean;
  lastDevice: 'web' | 'ios' | 'android';
}

export interface RatingSummary {
  score: number | null;
  votes: number | null;
  scale: number;
}

export interface ChapterHeadline {
  title: string;
  url: string;
}

export interface BookSummary {
  id: string;
  title: string;
  slug: string;
  author: string;
  coverImage: string;
  tags: string[];
  synopsis: string;
  rating: RatingSummary;
  latestChapter: ChapterHeadline | null;
  sourceUrl: string;
  lastSyncedAt: string;
}

export interface ChapterSummary {
  id: string;
  order: number;
  title: string;
  wordCount: number;
  releasedAt: string;
  url?: string;
}

export interface BookDetail extends BookSummary {
  chapters: ChapterSummary[];
  canonicalSource: string;
  status?: string | null;
  chaptersCount?: number | null;
}

export interface ChapterDetail extends ChapterSummary {
  bookSlug: string;
  contentHtml: string;
  contentText: string;
  estimatedReadingTime: number;
  prevChapterId?: string | null;
  nextChapterId?: string | null;
}

export interface NovelbinSearchRequest {
  query: string;
  limit?: number;
}

export interface BookSearchResponse {
  query: string;
  page: number;
  pageSize: number;
  totalPages: number;
  totalResults?: number | null;
  results: BookSummary[];
  fetchedAt: string;
}

export interface TtsJobRequest {
  bookId: string;
  chapterId: string;
  voice: VoiceProfile;
  speed: number;
  pitch: number;
}

export interface TtsJobStatus {
  jobId: string;
  status: 'queued' | 'in-progress' | 'succeeded' | 'failed';
  submittedAt: string;
  updatedAt: string;
  outputFile?: string;
  errorMessage?: string;
}

export interface ServiceHealth {
  service: 'api' | 'novelbin' | 'tts' | 'worker';
  status: 'pass' | 'warn' | 'fail';
  lastCheck: string;
  notes?: string;
}

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export const createSuccessResponse = <T>(
  data: T,
  meta: Record<string, unknown> = {}
): ApiSuccess<T> => ({
  success: true,
  data,
  meta,
});

export const createErrorResponse = (
  code: string,
  message: string,
  details: Record<string, unknown> = {}
): ApiError => ({
  success: false,
  error: { code, message, details },
});

export const mockBookSummary = (overrides: Partial<BookSummary> = {}): BookSummary => ({
  id: overrides.id ?? randomUUID(),
  title: overrides.title ?? 'Sample Light Novel',
  slug: overrides.slug ?? 'sample-light-novel',
  author: overrides.author ?? 'Unknown Author',
  coverImage:
    overrides.coverImage ??
    'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=600&q=80',
  tags: overrides.tags ?? ['adventure', 'fantasy'],
  synopsis:
    overrides.synopsis ??
    'A curated synopsis explaining why the novel matters to the Reader Suite backlog.',
  rating: overrides.rating ?? { score: 4.2, votes: 1200, scale: 10 },
  latestChapter:
    overrides.latestChapter ??
    {
      title: 'Chapter 1: Awakening',
      url: 'https://novelbin.me/novel-book/sample-light-novel/chapter-1',
    },
  sourceUrl: overrides.sourceUrl ?? 'https://novelbin.me/novel-book/sample-light-novel',
  lastSyncedAt: overrides.lastSyncedAt ?? new Date().toISOString(),
});

export const mockChapterSummary = (
  overrides: Partial<ChapterSummary> = {}
): ChapterSummary => ({
  id: overrides.id ?? randomUUID(),
  order: overrides.order ?? 1,
  title: overrides.title ?? 'Chapter 1 - Awakening',
  wordCount: overrides.wordCount ?? 3200,
  releasedAt: overrides.releasedAt ?? new Date().toISOString(),
});

export const buildBookSearchResponse = (
  query: string,
  count = 3,
  page = 1,
  pageSize = count
): BookSearchResponse => ({
  query,
  page,
  pageSize,
  totalPages: 1,
  totalResults: count,
  fetchedAt: new Date().toISOString(),
  results: Array.from({ length: count }, (_, idx) =>
    mockBookSummary({
      title: `Discovery ${idx + 1} for ${query}`,
      slug: `discovery-${idx + 1}-${query}`,
    })
  ),
});
