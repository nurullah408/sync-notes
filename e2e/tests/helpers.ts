import { expect, type Page } from '@playwright/test';
import type { NoteProperty, PropertyType } from '@sync-notes/shared';
import { E2E } from '../env';

type StoredNote = { id: string; title: string; content: string; folderId: string | null; createdAt: string; properties: NoteProperty[] };

export const titleInput = (page: Page) => page.getByRole('textbox', { name: 'Note Title:' });

/** Opens /notes, creates a note through the UI and gives it a title (stored). */
export async function createNote(page: Page, title: string): Promise<string> {
  await page.goto('/notes');
  await page.getByRole('button', { name: 'Create Fresh Note' }).click();
  await expect(page).toHaveURL(/\/notes\/[0-9a-f-]{36}$/);
  const id = new URL(page.url()).pathname.split('/').at(-1) ?? '';
  await titleInput(page).fill(title);
  await expectStored(page, id, (note) => expect(note.title).toBe(title));
  return id;
}

/** The note as the API has stored it (shares the page's auth cookies). */
export async function storedNote(page: Page, id: string): Promise<StoredNote> {
  const response = await page.request.get(`${E2E.apiUrl}/notes/${id}`);
  expect(response.ok()).toBe(true);
  return ((await response.json()) as { data: StoredNote }).data;
}

/** Retries until the stored note passes `check`: saves are debounced. */
export async function expectStored(
  page: Page,
  id: string,
  check: (note: StoredNote) => void,
): Promise<void> {
  await expect(async () => check(await storedNote(page, id))).toPass({ timeout: 5_000 });
}

export function storedValue(note: StoredNote, type: PropertyType) {
  return note.properties.find((p) => p.type === type)?.value;
}

export async function addProperty(page: Page, typeLabel: string): Promise<void> {
  await page.getByRole('button', { name: 'Add Property' }).click();
  await page.getByRole('menuitem', { name: typeLabel, exact: true }).click();
}
