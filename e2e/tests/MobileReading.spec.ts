import { expect, test } from '@playwright/test';
import { expectStored, titleInput } from './helpers';

test('a phone shows a long note path on one line with readable text', async ({ page }) => {
  // Arrange: a long-named note inside a long-named folder.
  const stamp = Date.now();
  const folder = `Quarterly planning folder ${stamp}`;
  const title = `Notes for the whole team ${stamp}`;
  await page.goto('/notes');
  await page.locator('button:has(.lucide-folder-plus)').click();
  await page.getByRole('textbox', { name: 'Folder name' }).fill(folder);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: `Options for ${folder}` }).click();
  await page.getByRole('menuitem', { name: 'New note' }).click();
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}$/);
  await titleInput(page).fill(title);
  const id = new URL(page.url()).pathname.split('/').at(-1) ?? '';
  await expectStored(page, id, (note) => expect(note.title).toBe(title));
  const path = page.getByRole('navigation', { name: 'breadcrumb' });
  const list = path.getByRole('list');
  await expect(list).toHaveCSS('font-size', '12px');

  for (const width of [390, 360]) {
    // Act
    await page.setViewportSize({ width, height: 844 });
    await page.reload();

    // Assert
    await expect(path).toContainText(title);
    await expect(list).toHaveCSS('font-size', '16px');
    await expect(page.getByRole('button', { name: 'Add Property' })).toHaveCSS('font-size', '16px');
    expect((await list.boundingBox())?.height).toBeLessThan(32);
    await expect(page.locator('[data-slot="avatar"]')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }

  // The whole row of the folder menu opens the note, not only its text.
  await page.goto('/notes');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('button', { name: `Options for ${folder}` }).click();
  await page.getByRole('menuitem', { name: 'New note' }).click();
  await expect(page).not.toHaveURL(new RegExp(`/notes(/${id})?$`));
  await page.setViewportSize({ width: 390, height: 844 });
  await path.getByRole('button', { name: folder }).click();
  const item = page.getByRole('menuitem', { name: title });
  const box = await item.boundingBox();
  await item.click({ position: { x: (box?.width ?? 0) - 6, y: 6 } });
  await expect(page).toHaveURL(new RegExp(`/notes/${id}$`));

  await page.goto('/settings/general');
  await expect(page.getByText('Choose light, dark, or follow your system')).toHaveCSS('font-size', '16px');
});
