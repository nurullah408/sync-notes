import type { NoteProperty } from "@sync-notes/shared";
import type { Entity } from "./Entity";

export interface Note extends Entity {
  title: string;
  folderId: string | null;
  content: string;
  searchContent: string;
  /** Ordered; always replaced as a whole. See apps/web/docs/TODO-note-properties.md */
  properties: NoteProperty[];
}

// The sidebar endpoint selects only these columns (no content, no properties).
export type NoteMeta = Omit<Note, "content" | "searchContent" | "properties">;
