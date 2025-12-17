import type { ApiResponse, BookSearchResponse } from '@reader-suite/api-contracts';

const BASE_URL = import.meta.env.VITE_API_BASE ?? '/api';
const DEFAULT_LIMIT = Number(import.meta.env.VITE_SEARCH_PAGE_SIZE ?? 9);

export type SearchMeta = {
  correlationId?: string;
  cacheStatus?: string;
  cachedAt?: string;
  cacheExpiresAt?: string;
  revalidateAfter?: string;
};

export type SearchSuccess = {
  data: BookSearchResponse;
  meta: SearchMeta;
};

export const fetchBooks = async (
  query: string,
  options: { signal?: AbortSignal } = {}
): Promise<SearchSuccess> => {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error('Search query is required');
  }

  const target = new URL(`${BASE_URL}/books/search`, window.location.origin);
  target.searchParams.set('query', trimmed);
  target.searchParams.set('limit', `${DEFAULT_LIMIT}`);

  const headers: Record<string, string> = {};
  const token = window.localStorage.getItem('readerSuiteToken');
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(target.toString(), {
    method: 'GET',
    cache: 'no-store',
    headers,
    signal: options.signal,
  });

  const payload = (await response.json().catch(async () => ({
    success: false,
    error: { code: 'INVALID_RESPONSE', message: await response.text() },
  }))) as ApiResponse<BookSearchResponse>;

  if (!response.ok || !payload.success) {
    const correlationId = (!payload.success ? payload.error.details?.correlationId : null) ?? (payload as any)?.meta?.correlationId;
    const error = new Error(
      !payload.success ? payload.error.message : 'Reader API returned an unexpected response'
    ) as Error & { meta?: SearchMeta };
    error.meta = { correlationId };
    throw error;
  }

  return {
    data: payload.data,
    meta: (payload.meta ?? {}) as SearchMeta,
  };
};
