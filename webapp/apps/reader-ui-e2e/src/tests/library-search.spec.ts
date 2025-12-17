import { expect, test } from '@playwright/test';

const buildSuccessPayload = (results: any[]) => ({
  success: true,
  data: {
    query: 'novel',
    page: 1,
    pageSize: results.length,
    totalPages: 1,
    totalResults: results.length,
    fetchedAt: new Date().toISOString(),
    results,
  },
  meta: {
    cacheStatus: 'miss',
    correlationId: 'e2e-test',
    cachedAt: new Date().toISOString(),
    cacheExpiresAt: new Date().toISOString(),
    revalidateAfter: new Date().toISOString(),
  },
});

test('displays search results from the API', async ({ page }) => {
  await page.route('**/api/books/search**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        buildSuccessPayload([
          {
            id: 'hero-of-darkness',
            slug: 'hero-of-darkness',
            title: 'Hero of Darkness',
            author: 'CrimsonWolfAuthor',
            coverImage: 'https://cdn.local/hero.jpg',
            synopsis: 'A mock synopsis for the happy path.',
            tags: ['Action', 'Fantasy'],
            rating: { score: 8.7, votes: 420, scale: 10 },
            latestChapter: {
              title: 'Chapter 1184: The One and Only',
              url: 'https://novelbin.me/novel-book/hero-of-darkness/chapter-1184',
            },
            sourceUrl: 'https://novelbin.me/novel-book/hero-of-darkness',
            lastSyncedAt: new Date().toISOString(),
          },
        ])
      ),
    });
  });

  await page.goto('/');
  await expect(page.getByText('Hero of Darkness')).toBeVisible();
  await expect(page.getByRole('link', { name: /view on novelbin/i })).toBeVisible();
});

test('shows empty state when search returns no matches', async ({ page }) => {
  await page.route('**/api/books/search**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(buildSuccessPayload([])),
    });
  });

  await page.goto('/');
  await expect(page.getByText(/No results for/i)).toBeVisible();
});

test('surfaces API errors with helpful messaging', async ({ page }) => {
  await page.route('**/api/books/search**', async (route) => {
    await route.fulfill({
      status: 502,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        error: {
          code: 'NOVELBIN_SEARCH_FAILED',
          message: 'NovelBin timed out',
          details: { correlationId: 'e2e-failure' },
        },
      }),
    });
  });

  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('NovelBin timed out');
});
