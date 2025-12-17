import { BookSearchResponse, buildBookSearchResponse, mockBookSummary } from '@reader-suite/api-contracts';

export const buildFeaturedResponse = (query: string): BookSearchResponse => {
  const base = buildBookSearchResponse(query, 3);
  return {
    ...base,
    results: base.results.map((book, idx) => ({
      ...book,
      rating: {
        ...book.rating,
        score: Number((7 + idx * 0.5).toFixed(1)),
        votes: (book.rating.votes ?? 800) + idx * 250,
      },
      latestChapter: {
        title: `Chapter ${idx + 1}: ${query}`,
        url: `${book.sourceUrl}/chapter-${idx + 1}`,
      },
    })),
  };
};

export const buildTtsSeed = () =>
  mockBookSummary({
    title: 'IPA Playground',
    slug: 'ipa-playground',
    tags: ['ipa', 'tts'],
  });
