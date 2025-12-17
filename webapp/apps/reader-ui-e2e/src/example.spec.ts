import { expect, test } from '@playwright/test';

test('renders dashboard heading', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/voice-ready library/i);
});
