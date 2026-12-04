import { expect, test as setup } from '@playwright/test';
import { E2E } from '../env';

// Signs in once through the real form; every test reuses the cookies.
setup('sign in', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(E2E.user.email);
  await page.getByLabel('Password').fill(E2E.user.password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page).toHaveURL(/\/notes$/);
  await page.context().storageState({ path: E2E.storageState });
});
