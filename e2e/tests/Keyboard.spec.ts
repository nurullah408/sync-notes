import { expect, test, type Page } from '@playwright/test';
import { createNote } from './helpers';

/** iOS keyboards shrink only the visual viewport, so fake just that. */
const fakeVisualViewport = () => {
  const viewport = Object.assign(new EventTarget(), {
    width: window.innerWidth,
    height: window.innerHeight,
    offsetTop: 0,
    offsetLeft: 0,
    pageTop: 0,
    pageLeft: 0,
    scale: 1,
  });
  Object.defineProperty(window, 'visualViewport', { value: viewport });
};

const setVisibleHeight = (page: Page, height: number) =>
  page.evaluate((value) => {
    Object.assign(window.visualViewport!, { height: value });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  }, height);

const caretBottom = (page: Page) =>
  page.evaluate(() => {
    const selection = window.getSelection()!;
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (rect.height) return rect.bottom;
    const node = selection.focusNode!;
    const line = node instanceof Element ? node : node.parentElement!;
    // On an empty line the cursor sits on its <br>; the line box adds spacing below.
    const element = line.querySelector('br') ?? line;
    return element.getBoundingClientRect().bottom;
  });

test('the cursor stays above a phone keyboard while typing', async ({ page }) => {
  // Arrange: a long note on a phone, cursor on the last line.
  await page.addInitScript(fakeVisualViewport);
  await createNote(page, 'Keyboard note');
  await page.setViewportSize({ width: 390, height: 844 });
  await setVisibleHeight(page, 844);
  const editor = page.locator('[contenteditable="true"]');
  await editor.click();
  for (let line = 1; line <= 30; line++) {
    await page.keyboard.type(`line ${line}`);
    await page.keyboard.press('Enter');
  }

  // Act: the keyboard opens.
  await setVisibleHeight(page, 400);

  // Assert
  await expect.poll(() => caretBottom(page)).toBeLessThanOrEqual(400);
  for (let line = 31; line <= 36; line++) {
    await page.keyboard.type(`line ${line}`);
    await page.keyboard.press('Enter');
  }
  await expect.poll(() => caretBottom(page)).toBeLessThanOrEqual(400);
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, -5000);
  await expect(page.getByText('line 1', { exact: true })).toBeInViewport({ ratio: 1 });

  await setVisibleHeight(page, 844);
  const shell = page.locator('[data-slot="sidebar-wrapper"]');
  await expect.poll(async () => (await shell.boundingBox())?.height).toBe(844);
});
