import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('signing up with a taken email reaches the API and says why it failed', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Name').fill('Taken');
  await page.getByLabel('Email').fill('e2e@sync-notes.test');
  await page.getByLabel('Password', { exact: true }).fill('long-enough-1');
  await page.getByLabel('Confirm Password').fill('long-enough-1');
  await page.getByRole('button', { name: /sign ?up/i }).click();

  await expect(page.getByText('This email is already exists')).toBeVisible();
});
