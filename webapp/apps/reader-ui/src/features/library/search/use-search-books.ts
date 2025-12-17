import { useQuery } from '@tanstack/react-query';
import { fetchBooks } from '../../../app/api';

const MIN_QUERY_LENGTH = 2;
const CACHE_WINDOW_MS = 5 * 60 * 1000;

export const useSearchBooks = (query: string) => {
  const trimmed = query.trim();
  const enabled = trimmed.length >= MIN_QUERY_LENGTH;

  return useQuery({
    queryKey: ['book-search', trimmed.toLowerCase()],
    queryFn: ({ signal }) => fetchBooks(trimmed, { signal }),
    enabled,
    staleTime: CACHE_WINDOW_MS,
    gcTime: CACHE_WINDOW_MS,
    retry: false,
  });
};
