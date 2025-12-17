import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { mockBookSummary } from '@reader-suite/api-contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibrarySearch } from './search-feature';
import { useSearchStore } from './search-store';
import { fetchBooks } from '../../../app/api';

vi.mock('../../../app/api', () => ({
  fetchBooks: vi.fn(),
}));

const mockedFetchBooks = vi.mocked(fetchBooks);

const renderWithClient = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <LibrarySearch />
    </QueryClientProvider>
  );
};

describe('LibrarySearch feature', () => {
  beforeEach(() => {
    useSearchStore.setState({ query: 'novel' });
    mockedFetchBooks.mockReset();
  });

  it('renders book results returned from the API', async () => {
    mockedFetchBooks.mockResolvedValue({
      data: {
        query: 'novel',
        page: 1,
        pageSize: 1,
        totalPages: 1,
        totalResults: 1,
        fetchedAt: new Date().toISOString(),
        results: [mockBookSummary({ title: 'Test Novel' })],
      },
      meta: { cacheStatus: 'miss' },
    });

    renderWithClient();
    expect(await screen.findByText('Test Novel')).toBeInTheDocument();
  });

  it('surface error state from the API', async () => {
    mockedFetchBooks.mockRejectedValue(new Error('Network error'));
    renderWithClient();
    expect(await screen.findByRole('alert')).toHaveTextContent(/Network error/i);
  });

  it('allows retrying after API failure', async () => {
    mockedFetchBooks
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        data: {
          query: 'novel',
          page: 1,
          pageSize: 1,
          totalPages: 1,
          totalResults: 1,
          fetchedAt: new Date().toISOString(),
          results: [mockBookSummary({ title: 'Retry Novel' })],
        },
        meta: { cacheStatus: 'miss' },
      });

    renderWithClient();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Network error/i);

    const retryButton = screen.getByRole('button', { name: /retry/i });
    fireEvent.click(retryButton);

    expect(await screen.findByText('Retry Novel')).toBeInTheDocument();
    expect(mockedFetchBooks).toHaveBeenCalledTimes(2);
  });
});
