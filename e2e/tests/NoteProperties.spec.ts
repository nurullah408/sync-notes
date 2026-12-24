import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { E2E } from '../env';
import {
  addProperty,
  createNote,
  expectStored,
  storedNote,
  storedValue,
  titleInput,
} from './helpers';

// Browser → API → database → reload. Rules and edge cases live in the unit
// tests (packages/shared, apps/api, apps/web); these cover what only the whole
// stack in a real browser can show.

test('every property type survives a reload', async ({ page }) => {
  const id = await createNote(page, 'All property types');
  for (const label of ['Text', 'Number', 'Select', 'Multi-select', 'Checkbox', 'URL', 'Email', 'Created time']) {
    await addProperty(page, label);
  }

  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('hello');
  await page.getByRole('spinbutton', { name: 'Number' }).fill('42.5');
  await page.getByRole('button', { name: 'Select: Empty', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search or create a Select option' }).fill('Doing');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Multi-select: Empty' }).click();
  const multiSearch = page.getByRole('textbox', { name: 'Search or create a Multi-select option' });
  await multiSearch.fill('Red');
  await multiSearch.press('Enter');
  await multiSearch.fill('Blue');
  await multiSearch.press('Enter');
  await page.keyboard.press('Escape');
  await page.getByRole('checkbox', { name: 'Checkbox' }).click();
  await expect(page.getByRole('checkbox', { name: 'Checkbox' })).toBeChecked();
  await page.getByRole('textbox', { name: 'URL', exact: true }).fill('https://example.com');
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill('you@example.com');

  await expectStored(page, id, (note) => {
    expect(storedValue(note, 'text')).toBe('hello');
    expect(storedValue(note, 'number')).toBe(42.5);
    expect(storedValue(note, 'checkbox')).toBe(true);
    expect(storedValue(note, 'url')).toBe('https://example.com');
    expect(storedValue(note, 'email')).toBe('you@example.com');
    expect(storedValue(note, 'multiSelect')).toHaveLength(2);
    expect(storedValue(note, 'select')).toEqual(expect.any(String));
  });

  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('hello');
  await expect(page.getByRole('spinbutton', { name: 'Number' })).toHaveValue('42.5');
  await expect(page.getByRole('button', { name: 'Select: Doing' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Multi-select: Red, Blue' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Checkbox' })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'URL', exact: true })).toHaveValue('https://example.com');
  await expect(page.getByRole('textbox', { name: 'Email', exact: true })).toHaveValue('you@example.com');
  const { createdAt } = await storedNote(page, id);
  await expect(page.locator(`time[datetime="${createdAt}"]`)).toBeVisible();
});

test('quick edits survive leaving the note mid-save, and each note keeps its own values', async ({ page }) => {
  const otherId = await createNote(page, 'Other note');
  const id = await createNote(page, 'Quick edits');
  await addProperty(page, 'Text');
  await addProperty(page, 'Checkbox');
  await expectStored(page, id, (note) => expect(note.properties).toHaveLength(2));

  // The checkbox saves at once; the text is typed last, so when the page leaves
  // the note it exists only in the pending (500 ms) debounced save, which must
  // be flushed rather than dropped.
  await page.getByRole('checkbox', { name: 'Checkbox' }).click();
  await expect(page.getByRole('checkbox', { name: 'Checkbox' })).toBeChecked();
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill('typed just before leaving');
  await page.getByRole('link', { name: 'Other note' }).click();

  await expect(page).toHaveURL(new RegExp(`/notes/${otherId}$`));
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveCount(0);
  await expectStored(page, id, (note) => {
    expect(storedValue(note, 'text')).toBe('typed just before leaving');
    expect(storedValue(note, 'checkbox')).toBe(true);
  });

  await page.getByRole('link', { name: 'Quick edits' }).click();
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('typed just before leaving');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('typed just before leaving');
  await expect(page.getByRole('checkbox', { name: 'Checkbox' })).toBeChecked();
});

test('an invalid URL is never saved and explains itself after blur', async ({ page }) => {
  const id = await createNote(page, 'Invalid URL');
  await addProperty(page, 'URL');
  await addProperty(page, 'Checkbox');
  const url = page.getByRole('textbox', { name: 'URL', exact: true });

  await url.fill('example.com');
  await url.blur();
  await expect(url).toHaveAttribute('aria-invalid', 'true');
  await expect(url).toHaveAccessibleDescription(/starting with https:\/\//);

  // The checkbox save sends the whole array: proof a save happened, without the URL.
  await page.getByRole('checkbox', { name: 'Checkbox' }).click();
  await expect(page.getByRole('checkbox', { name: 'Checkbox' })).toBeChecked();
  await expectStored(page, id, (note) => {
    expect(storedValue(note, 'checkbox')).toBe(true);
    expect(storedValue(note, 'url')).toBe('');
  });
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'URL', exact: true })).toHaveValue('');
});

test('with many properties the pane scrolls as one, with header and title pinned', async ({ page }) => {
  // Enough rows to overflow the 720 px Desktop Chrome viewport. Stored through the
  // API: this test is about layout, and 30 menu round-trips (adding is covered
  // above) pushed it past the test timeout when the suite runs in parallel.
  const count = 30;
  const id = await createNote(page, 'Long property list');
  const properties = Array.from({ length: count }, (_, i) => ({
    id: randomUUID(),
    name: `Text ${i + 1}`,
    type: 'text',
    value: '',
  }));
  const response = await page.request.patch(`${E2E.apiUrl}/notes/${id}`, { data: { properties } });
  expect(response.ok()).toBe(true);
  await page.reload();
  await expect(page.getByRole('textbox', { name: `Text ${count}`, exact: true })).toBeVisible();

  const editor = page.locator('[contenteditable="true"]').first();
  const title = titleInput(page);
  const titleTop = (await title.boundingBox())?.y;

  const layout = await editor.evaluate((el) => {
    const scrollable: HTMLElement[] = [];
    for (let node = el.parentElement; node; node = node.parentElement) {
      const { overflowY } = getComputedStyle(node);
      if (overflowY === 'auto' || overflowY === 'scroll') scrollable.push(node);
    }
    const pane = scrollable[0];
    const overflows = !!pane && pane.scrollHeight > pane.clientHeight;
    // The scrollbar belongs to the whole pane (as in Notion): the title scrolls
    // inside it and stays visible only because it is sticky.
    const titleInsidePane = !!pane?.contains(document.getElementById('noteTitle'));
    pane?.scrollTo({ top: pane.scrollHeight });
    return {
      scrollContainers: scrollable.length,
      paneOverflows: overflows,
      titleInsidePane,
      editorScrolls: el.scrollHeight > el.clientHeight + 1,
      documentScrolls: document.documentElement.scrollHeight > window.innerHeight + 1,
    };
  });

  expect(layout).toEqual({
    scrollContainers: 1,
    paneOverflows: true,
    titleInsidePane: true,
    editorScrolls: false,
    documentScrolls: false,
  });
  await expect(editor).toBeInViewport();
  await expect(title).toBeInViewport();
  expect((await title.boundingBox())?.y).toBe(titleTop);
});
