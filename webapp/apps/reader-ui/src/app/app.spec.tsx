import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  it('renders heading and search input', () => {
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <Dashboard />
      </QueryClientProvider>
    );

    expect(screen.getByText(/voice-ready library/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/search novelbin/i)).toBeInTheDocument();
  });
});
