import { BookGrid, StatCard } from '@reader-suite/ui';
import clsx from 'clsx';
import { useEffect } from 'react';
import { useSearchStore } from './search-store';
import { useSearchBooks } from './use-search-books';
import type { SearchMeta } from '../../../app/api';

type SearchErrorInfo = Error & { meta?: SearchMeta };

const formatTimestamp = (iso?: string) => {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const statusLabel: Record<string, string> = {
  miss: 'Fresh',
  hit: 'Cached',
  stale: 'Stale (refreshing)',
};

export const LibrarySearch = () => {
  const query = useSearchStore((state) => state.query);
  const setQuery = useSearchStore((state) => state.setQuery);
  const trimmedQuery = query.trim();
  const { data, error, isFetching, refetch } = useSearchBooks(query);

  const books = data?.data.results ?? [];
  const searchMeta = (data?.meta ?? {}) as SearchMeta;
  const hasResults = books.length > 0;
  const hasValidQuery = trimmedQuery.length >= 2;
  const correlationId = searchMeta.correlationId;
  const cacheStatus = searchMeta.cacheStatus ?? (hasResults ? 'miss' : 'idle');

  return (
    <section className="grid gap-6 rounded-2xl bg-slate-950/40 p-6 shadow-inner shadow-slate-900/40 lg:grid-cols-[2fr,1fr]">
      <div className="space-y-4">
        <SearchForm query={query} onQueryChange={setQuery} isLoading={isFetching} />
        <SearchStatus
          isFetching={isFetching}
          cacheStatus={cacheStatus}
          fetchedAt={data?.data.fetchedAt}
          correlationId={correlationId}
        />
        {error && (
          <SearchError
            message={(error as Error).message}
            correlationId={(error as SearchErrorInfo).meta?.correlationId}
            onRetry={() => refetch()}
          />
        )}
        {hasResults && <BookGrid books={books} />}
        {!hasResults && hasValidQuery && !isFetching && !error && (
          <SearchEmptyState query={trimmedQuery} correlationId={correlationId} />
        )}
        {!hasValidQuery && (
          <p className="text-sm text-slate-400" role="status">
            Enter at least two characters to search NovelBin.
          </p>
        )}
      </div>
      <aside className="space-y-4">
        <StatCard
          label="Results Returned"
          value={hasResults ? books.length : 0}
          hint={`Total pages: ${data?.data.totalPages ?? '—'}`}
        />
        <StatCard
          label="Cache Status"
          value={(statusLabel[cacheStatus] ?? cacheStatus).toUpperCase()}
          hint={`Last sync ${formatTimestamp(data?.data.fetchedAt)}`}
        />
        <StatCard
          label="Correlation ID"
          value={correlationId ?? '—'}
          hint="Share this value when reporting issues"
        />
      </aside>
    </section>
  );
};

type SearchFormProps = {
  query: string;
  onQueryChange: (value: string) => void;
  isLoading?: boolean;
};

const SearchForm = ({ query, onQueryChange, isLoading }: SearchFormProps) => (
  <form
    className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 shadow-lg shadow-black/20"
    onSubmit={(evt) => evt.preventDefault()}
  >
    <label htmlFor="library-search" className="text-xs font-semibold uppercase tracking-[0.35em] text-slate-500">
      Search NovelBin
    </label>
    <div className="mt-2 flex gap-3">
      <input
        id="library-search"
        value={query}
        onChange={(evt) => onQueryChange(evt.target.value)}
        placeholder="Type a title, author, or keyword…"
        autoComplete="off"
        className="flex-1 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-base text-slate-100 shadow-inner shadow-black/30 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-400/40"
      />
      <span
        className={clsx(
          'self-center rounded-full px-3 py-1 text-xs font-semibold',
          isLoading ? 'bg-amber-500/20 text-amber-200' : 'bg-emerald-500/10 text-emerald-200'
        )}
      >
        {isLoading ? 'Refreshing' : 'Live'}
      </span>
    </div>
    <p className="mt-2 text-xs text-slate-500">Use the caret/enter keys to explore results—data refreshes automatically.</p>
  </form>
);

type SearchStatusProps = {
  isFetching: boolean;
  cacheStatus: string;
  fetchedAt?: string;
  correlationId?: string;
};

const SearchStatus = ({ isFetching, cacheStatus, fetchedAt, correlationId }: SearchStatusProps) => (
  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400" role="status">
    <span
      className={clsx('rounded-full px-3 py-1 text-xs font-semibold', {
        'bg-amber-500/10 text-amber-200': cacheStatus === 'stale' || isFetching,
        'bg-emerald-500/10 text-emerald-200': cacheStatus === 'miss' || cacheStatus === 'hit',
        'bg-slate-800 text-slate-300': cacheStatus === 'idle',
      })}
    >
      {statusLabel[cacheStatus] ?? cacheStatus}
    </span>
    <span>Fetched at {formatTimestamp(fetchedAt)}</span>
    {correlationId && <span className="truncate text-xs text-slate-500">Ref {correlationId}</span>}
  </div>
);

const SearchError = ({
  message,
  correlationId,
  onRetry,
}: {
  message: string;
  correlationId?: string;
  onRetry: () => void;
}) => {
  useEffect(() => {
    if (correlationId) {
      console.info('Search request failed', { correlationId, message });
    }
  }, [correlationId, message]);

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200 shadow shadow-rose-900/40"
    >
      <p className="font-semibold">We could not reach NovelBin.</p>
      <p>{message}</p>
      {correlationId && <p className="text-xs text-rose-300">Reference: {correlationId}</p>}
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex items-center rounded-full border border-rose-400/60 px-4 py-1 text-xs font-semibold text-rose-100 transition hover:border-rose-300 hover:text-white"
      >
        Retry
      </button>
    </div>
  );
};

const SearchEmptyState = ({ query, correlationId }: { query: string; correlationId?: string }) => (
  <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-12 text-center text-slate-400">
    <p className="text-base font-semibold text-slate-200">No results for “{query}”.</p>
    <p className="mt-2 text-sm">Try another keyword or broaden your search. We refresh cache automatically.</p>
    {correlationId && <p className="mt-2 text-xs text-slate-500">Ref {correlationId}</p>}
  </div>
);
