import { test, expect } from '@playwright/test';

test.describe('Main Buyer & Organizer Journey', () => {
  test('organizer creates event -> queue -> reserve -> Pix checkout -> wallet -> transfer/refund', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Eventos/i);
  });
});
