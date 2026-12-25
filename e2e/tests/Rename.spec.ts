import { expect, test } from '@playwright/test';
import { createNote, expectStored, titleInput } from './helpers';

test('renaming the open note from its sidebar menu updates the page and is stored', async ({ page }) => {
  // Arrange: an open note.
  const id = await createNote(page, 'Before rename');
  const sidebar = page.locator('[data-sidebar="sidebar"]').first();
  await sidebar.getByRole('button', { name: /^Options for Before rename/ }).first().click();

  // Act
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  const field = sidebar.getByRole('textbox', { name: 'Note name' });
  await expect(field).toBeFocused();
  const title = `After rename ${id.slice(0, 8)}`;
  await field.fill(title);
  await field.press('Enter');

  // Assert
  await expect(titleInput(page)).toHaveValue(title);
  await expectStored(page, id, (note) => expect(note.title).toBe(title));
  await page.reload();
  await expect(titleInput(page)).toHaveValue(title);
});
