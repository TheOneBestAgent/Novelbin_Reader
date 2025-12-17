import type { BookSummary } from '@reader-suite/api-contracts';

type PageShellProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

export const PageShell = ({ title, subtitle, children }: PageShellProps) => (
  <div className="min-h-screen bg-slate-950 text-slate-100">
    <header className="px-6 py-8 border-b border-slate-800">
      <p className="text-sm uppercase tracking-[0.3em] text-rose-300">Reader Suite</p>
      <h1 className="text-3xl font-semibold mt-2">{title}</h1>
      {subtitle && <p className="text-slate-400 mt-1 max-w-2xl">{subtitle}</p>}
    </header>
    <main className="px-6 py-8 space-y-8">{children}</main>
  </div>
);

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
};

export const StatCard = ({ label, value, hint }: StatCardProps) => (
  <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 shadow-xl shadow-slate-900/30">
    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
    <p className="text-3xl font-semibold mt-3 text-rose-200">{value}</p>
    {hint && <p className="text-xs text-slate-500 mt-2">{hint}</p>}
  </div>
);

type BookGridProps = {
  books: BookSummary[];
};

export const BookGrid = ({ books }: BookGridProps) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {books.map((book) => (
      <article
        key={book.id}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden flex flex-col shadow-lg shadow-slate-900/40"
      >
        <img src={book.coverImage} alt={book.title} className="h-48 w-full object-cover" />
        <div className="p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
            <span aria-label={`Author ${book.author}`} className="uppercase tracking-[0.3em] text-rose-300">
              {book.author}
            </span>
            {book.latestChapter && (
              <span className="truncate text-slate-500" title={book.latestChapter.title}>
                {book.latestChapter.title}
              </span>
            )}
          </div>
          <h2 className="text-xl font-semibold">{book.title}</h2>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span aria-label={`Rating ${book.rating.score ?? 'not available'}`}>
              ⭐ {book.rating.score ?? '—'}
            </span>
            {book.rating.votes && <span>({book.rating.votes} votes)</span>}
          </div>
          <p className="text-sm text-slate-300 line-clamp-3">{book.synopsis}</p>
          <div className="flex items-center gap-2 flex-wrap">
            {book.tags.map((tag) => (
              <span
                key={`${book.id}-${tag}`}
                className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300"
              >
                {tag}
              </span>
            ))}
          </div>
          <a
            href={book.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center justify-center rounded-full border border-rose-400/40 px-3 py-1 text-xs font-semibold text-rose-200 transition hover:border-rose-300 hover:text-rose-100"
          >
            View on NovelBin
          </a>
        </div>
      </article>
    ))}
  </div>
);
