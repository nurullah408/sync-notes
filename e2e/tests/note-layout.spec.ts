import { expect, test, type Page } from '@playwright/test';
import { addProperty, createNote } from './helpers';

const LONG_TEXT =
  'Collapsing the sidebar must not reflow this paragraph. '.repeat(14).trim();

/** A note whose first paragraph wraps over several lines. */
async function noteWithLongParagraph(page: Page, title: string) {
  await createNote(page, title);
  await addProperty(page, 'Text');
  await page.locator('[contenteditable="true"]').first().click();
  await page.keyboard.insertText(LONG_TEXT);
  return page.locator('[contenteditable="true"] p').first();
}

/** Collapses the sidebar, recording `measure` on every frame of its animation. */
async function collapseSidebarWhileSampling(page: Page, measure: string): Promise<number[]> {
  await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    const samples: number[] = [];
    const tick = () => {
      if (el) samples.push(Math.round(el.getBoundingClientRect().width));
      if (samples.length < 40) requestAnimationFrame(tick); // ~650 ms at 60 fps
    };
    requestAnimationFrame(tick);
    (window as unknown as { __samples: number[] }).__samples = samples;
  }, measure);
  await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
  await page.waitForFunction(() => (window as unknown as { __samples: number[] }).__samples.length >= 40);
  return page.evaluate(() => (window as unknown as { __samples: number[] }).__samples);
}

test('collapsing the sidebar keeps the note text width on every frame', async ({ page }) => {
  // Arrange
  const paragraph = await noteWithLongParagraph(page, 'Sidebar collapse');
  const before = Math.round((await paragraph.boundingBox())?.width ?? 0);

  // Act
  const widths = await collapseSidebarWhileSampling(page, '[contenteditable="true"] p');

  // Assert: a constant width means no line ever re-wraps during the animation.
  expect(new Set([before, ...widths])).toEqual(new Set([before]));
});

test('title, properties and editor share one centred column of the reading width', async ({ page }) => {
  // Arrange: the 1280 px viewport leaves the pane wider than the column.
  await noteWithLongParagraph(page, 'Centred column');

  // Act
  const layout = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const remPx = parseFloat(rootStyle.fontSize);
    const readingWidth = Math.round(parseFloat(rootStyle.getPropertyValue('--container-editor')) * remPx);
    const box = (el: Element | null) => el?.getBoundingClientRect();
    const parts = [
      box(document.getElementById('noteTitle')),
      box(document.querySelector('section[aria-label="Properties"]')),
      box(document.querySelector('[contenteditable="true"]')),
    ];
    let pane: HTMLElement | null = document.querySelector('[contenteditable="true"]');
    while (pane && getComputedStyle(pane).overflowY !== 'auto') pane = pane.parentElement;
    const paneBox = box(pane);
    const centre = (b?: DOMRect) => (b ? b.left + b.width / 2 : NaN);
    return {
      widths: [...new Set(parts.map((b) => Math.round(b?.width ?? NaN)))],
      lefts: [...new Set(parts.map((b) => Math.round(b?.left ?? NaN)))].length,
      centred: Math.abs(centre(parts[2]) - centre(paneBox)) <= 1,
      readingWidth,
    };
  });

  // Assert
  expect(layout).toEqual({
    widths: [layout.readingWidth],
    lefts: 1,
    centred: true,
    readingWidth: layout.readingWidth,
  });
});
