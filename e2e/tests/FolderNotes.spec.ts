import { expect, test } from '@playwright/test';
import { expectStored, storedNote, titleInput } from './helpers';

test('notes added from a folder menu are stored in that folder and all visible', async ({ page }) => {
  // Arrange: a collapsed folder.
  await page.goto('/notes');
  const sidebar = page.locator('[data-sidebar="sidebar"]').first();
  await expect(page.getByRole('button', { name: 'Create Fresh Note' })).toBeVisible();
  await page.locator('button:has(svg.lucide-folder-plus)').click();
  const field = sidebar.getByRole('textbox', { name: 'Folder name' });
  await expect(field).toBeFocused();
  const name = `Projects ${Date.now()}`;
  await field.fill(name);
  await field.press('Enter');
  await sidebar.getByRole('button', { name: `Collapse ${name}` }).click();

  // Act
  const ids: string[] = [];
  for (const n of [1, 2, 3]) {
    await sidebar.getByRole('button', { name: `Options for ${name}`, exact: true }).click();
    const created = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/notes'));
    await page.getByRole('menuitem', { name: 'New note' }).click();
    const { data } = (await (await created).json()) as { data: { id: string } };
    ids.push(data.id);
    await expect(page).toHaveURL(new RegExp(`/notes/${data.id}$`));
    await titleInput(page).fill(`${name} note ${n}`);
    await expectStored(page, data.id, (note) => expect(note.title).toBe(`${name} note ${n}`));
  }

  // Assert
  const third = sidebar.locator(`a[href="/notes/${ids[2]}"]`);
  await expect(sidebar.getByRole('button', { name: `Collapse ${name}` })).toBeVisible();
  await expect(third).toBeInViewport({ ratio: 1 });
  await expectStored(page, ids[2]!, (note) => expect(note.folderId).not.toBeNull());
  const { folderId } = await storedNote(page, ids[2]!);
  await page.reload();
  await expect(third).toBeInViewport({ ratio: 1 });
  await expectStored(page, ids[0]!, (note) => expect(note.folderId).toBe(folderId));
});
