import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { mockBookSummary } from '@reader-suite/api-contracts';
import { describe, expect, it } from 'vitest';

import { BookGrid, PageShell, StatCard } from './shared';

describe('shared-ui components', () => {
  it('frames a page shell with title and subtitle', () => {
    render(
      <PageShell title="Dashboard" subtitle="Tailwind shell test">
        Content
      </PageShell>
    );
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText(/Tailwind shell test/i)).toBeInTheDocument();
  });

  it('renders stat cards', () => {
    render(<StatCard label="Stories" value={7} hint="Ready for dev" />);
    expect(screen.getByText('Stories')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('renders book metadata grid', () => {
    render(<BookGrid books={[mockBookSummary({ title: 'Tester' })]} />);
    expect(screen.getByText('Tester')).toBeInTheDocument();
  });
});
