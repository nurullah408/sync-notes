import { expect, test } from '@playwright/test';
import { createNote, titleInput } from './helpers';

test('the sidebar fills a small screen and gets out of the way of the chosen note', async ({ page }) => {
  const title = `numbat${Date.now()}`;
  await createNote(page, title);
  const sidebar = page.locator('[data-mobile="true"]');
  const link = sidebar.getByRole('link', { name: title });
  const open = () => page.locator('[data-sidebar="trigger"]').first().click();

  for (const width of [390, 700]) {
    // Arrange
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/notes');

    // Act
    await open();

    // Assert
    await expect.poll(async () => (await sidebar.boundingBox())?.width).toBe(width);
    await expect(link).toHaveCSS('font-size', '16px');

    // Create buttons bottom left, search bottom right
    const boxOf = async (name: string) =>
      (await sidebar.getByRole('button', { name, exact: true }).boundingBox()) ?? { x: NaN, y: NaN, width: NaN, height: NaN };
    const [note, folder, search] = [await boxOf('New note'), await boxOf('New folder'), await boxOf('Search')];
    for (const button of [note, folder, search]) expect(button.y + button.height).toBeGreaterThan(844 - 24);
    expect(note.x).toBeLessThan(folder.x);
    expect(folder.x + folder.width).toBeLessThan(width / 2);
    expect(search.x + search.width).toBeGreaterThan(width - 24);

    await link.click();
    await expect(sidebar).toBeHidden();
    await expect(titleInput(page)).toHaveValue(title);

    // The note already on screen
    await open();
    await link.click();
    await expect(sidebar).toBeHidden();

    await open();
    await sidebar.getByRole('button', { name: 'Search' }).click();
    await page.getByPlaceholder('Search').fill(title);
    await page.locator('button[aria-description="Note link"]').click();
    await expect(sidebar).toBeHidden();
  }

  await page.setViewportSize({ width: 1280, height: 720 });
  const desktop = page.locator('[data-slot="sidebar-container"]');
  await expect.poll(async () => (await desktop.boundingBox())?.width).toBe(256);
  await expect(desktop.getByRole('link', { name: title })).toHaveCSS('font-size', '14px');
});
