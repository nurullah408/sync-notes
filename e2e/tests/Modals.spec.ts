import { expect, test } from '@playwright/test';
import { createNote } from './helpers';

test('the search modal fits small screens and its results scroll', async ({ page }) => {
  const word = `quokka${Date.now()}`;
  for (const n of [1, 2, 3]) await createNote(page, `${word} ${n}`);
  await createNote(page, `${word} ${'unbroken'.repeat(12)}`);

  for (const size of [{ width: 360, height: 640 }, { width: 844, height: 390 }]) {
    // Arrange
    await page.setViewportSize(size);
    await page.goto('/notes');
    if (size.width < 768) await page.locator('[data-sidebar="trigger"]').first().click();

    // Act
    await page.getByRole('button', { name: 'Search' }).click();
    const dialog = page.getByRole('dialog').filter({ has: page.getByPlaceholder('Search') }).last();
    await page.getByPlaceholder('Search').fill(word);
    const results = dialog.locator('button[aria-description="Note link"]');
    await expect(results).toHaveCount(4);

    // Assert
    await expect(dialog).toBeInViewport({ ratio: 1 });
    const list = results.first().locator('xpath=..');
    expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await list.hover();
    await page.mouse.wheel(0, 5000);
    await expect(results.last()).toBeInViewport({ ratio: 1 });
    await expect(page.getByPlaceholder('Search')).toBeInViewport({ ratio: 1 });
  }
});
