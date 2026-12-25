import { expect, test, type Page } from '@playwright/test';
import { E2E } from '../env';
import { addProperty, createNote, titleInput } from './helpers';

/** Holds GET /notes/:id until `release` is called, so the loading state stays on screen. */
async function holdNoteRequest(page: Page, id: string) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.href === `${E2E.apiUrl}/notes/${id}`,
    async (route) => {
      await gate;
      await route.continue();
    },
  );
  return release;
}

const box = async (page: Page, selector: string) => {
  const b = await page.locator(selector).first().boundingBox();
  return { left: Math.round(b?.x ?? NaN), top: Math.round(b?.y ?? NaN), width: Math.round(b?.width ?? NaN) };
};

test('a loading note shows the real header and a skeleton exactly where the note will be', async ({ page }) => {
  // Arrange: a note with a property, reloaded with its request held open.
  const id = await createNote(page, 'Loading skeleton');
  await addProperty(page, 'Text');
  const release = await holdNoteRequest(page, id);
  await page.reload();

  // Act: measure the loading state, then let the note arrive and measure again.
  const skeleton = page.getByRole('status', { name: 'Loading note' });
  await expect(skeleton).toBeVisible();
  const loading = {
    // The header is the real one, usable before the note arrives.
    themeMenu: await page.getByRole('button', { name: 'Change theme' }).isVisible(),
    body: await box(page, '[role="status"][aria-label="Loading note"]'),
  };
  release();
  await expect(titleInput(page)).toBeVisible();
  const loaded = { themeMenu: true, body: await box(page, 'section[aria-label="Properties"]') };

  // Assert: same column (left, width) and no vertical jump (top) when the note replaces it.
  expect(loading).toEqual(loaded);
});
