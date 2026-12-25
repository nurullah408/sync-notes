import { expect, test } from '@playwright/test';

test('the chosen theme is applied and survives a reload', async ({ page }) => {
  // Arrange: the General settings page, which starts on the system theme.
  await page.goto('/settings/general');
  const html = page.locator('html');

  // Act: pick Dark.
  await page.getByRole('button', { name: 'Theme', exact: true }).click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();

  // Assert: applied now, and still applied after a reload.
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: 'Theme', exact: true })).toHaveText('Dark');
});

test('the Account page offers a password reset link for the signed-in user', async ({ page }) => {
  // Arrange: the Account page, with the API call stubbed (mail is disabled in e2e).
  await page.route('**/users/forgot-password', (route) =>
    route.fulfill({ status: 201, json: { message: 'Password reset email sent' } }),
  );
  await page.goto('/settings/account');

  // Act
  await page.getByRole('button', { name: 'Reset Password' }).click();

  // Assert: the confirmation names the account's email.
  await expect(page.getByRole('status')).toContainText('e2e@sync-notes.test');
});

test('the reset-password page rejects mismatched passwords and a missing token', async ({ page }) => {
  await page.goto('/reset-password');
  await expect(page.getByRole('alert')).toContainText('missing its token');

  await page.goto('/reset-password?token=abc');
  await page.getByLabel('New password').fill('long-enough-1');
  await page.getByLabel('Confirm password').fill('different-two');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('alert')).toContainText('Passwords do not match');
});

test('a collapsed sidebar can be reopened from the settings header', async ({ page }) => {
  // Arrange: a settings page with the sidebar open (its own toggle is the first one).
  await page.goto('/settings/account');
  const toggles = page.getByRole('button', { name: 'Toggle Sidebar' });
  const sidebar = page.locator('[data-slot="sidebar"][data-state]').first();
  await expect(sidebar).toHaveAttribute('data-state', 'expanded');

  // Act: collapse it from the sidebar, then reopen it from the page header.
  await toggles.first().click();
  await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
  await page.locator('[data-slot="sidebar-inset"]').getByRole('button', { name: 'Toggle Sidebar' }).click();

  // Assert
  await expect(sidebar).toHaveAttribute('data-state', 'expanded');
});
