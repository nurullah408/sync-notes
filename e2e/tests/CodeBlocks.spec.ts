import { expect, test, type Page } from '@playwright/test';
import { createNote, expectStored } from './helpers';

const token = (page: Page, text: string) =>
  page.locator('[contenteditable="true"] code span').getByText(text, { exact: true });

test('a code block keeps its language and colours across a reload', async ({ page }) => {
  // Arrange: a block started from a Markdown fence.
  const id = await createNote(page, `Code note ${Date.now()}`);
  const editor = page.locator('[contenteditable="true"]');
  await editor.click();
  await page.keyboard.type('```ts ');
  await page.keyboard.type('[null] # hi');
  await expect(token(page, 'null')).toHaveClass(/text-primary/);

  // Act: JSON and Bash are the grammars added on top of Lexical's own, so this
  // also proves they survive the production build.
  await page.getByRole('button', { name: 'Code language: TypeScript' }).click();
  await page.getByRole('menuitemradio', { name: 'Bash' }).click();
  await expect(token(page, '# hi')).toHaveClass(/italic/);
  await page.getByRole('button', { name: 'Code language: Bash' }).click();
  await page.getByRole('menuitemradio', { name: 'JSON' }).click();
  await expect(token(page, 'null')).toHaveClass(/text-destructive/);

  // Assert
  await expectStored(page, id, (note) => expect(note.content).toContain('"language":"json"'));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Code language: JSON' })).toBeVisible();
  await expect(token(page, 'null')).toHaveClass(/text-destructive/);
});
