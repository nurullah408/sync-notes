# Note Properties (Notion-style)

Add a list of typed properties to each note, editable above the editor body and
autosaved like title/content. v1 types: Text, Number, Select, Multi-select,
Checkbox, URL, Email, Created Time.

## Scope

- **In:** per-note typed properties; select/multi-select options; created-time display;
  rename, change type, reorder (move up/down), delete.
- **Out (v1):** Date, Last-edited-time and formula types; filtering/sorting notes by
  property; property values in search (`searchContent` stays editor text only); shared
  folder-level schemas; drag-to-reorder.
- **Out (separate feature):** sub-notes via `Note.parentNoteId` (self-referential FK,
  `onDelete: SetNull`, write-time cycle guard) — tracked in
  `apps/web/docs/TODO-note-links-backlinks-subpages.md`. This plan only drops the `Edge`
  table it replaces; it does not add `parentNoteId`.

## Data model

| Column            | Prisma type | Postgres | Notes                                             |
| ----------------- | ----------- | -------- | ------------------------------------------------- |
| `Note.properties` | `Json`      | `jsonb`  | ordered array of `NoteProperty`; `@default("[]")` |

`jsonb` (not `json`) is stored in binary form — no per-scan re-parse, and it can take a
GIN index later if server-side property filtering is ever needed. The column default also
backfills existing rows, so no data migration is needed.

Defined once in **`packages/shared/src/note-properties.ts`** (`@sync-notes/shared`) and
imported by both apps — never copied. The package also holds `PROPERTY_TYPES`,
`OPTION_COLORS`, `PROPERTY_LIMITS`, `propertyValueError` (the value rules below),
`defaultValueFor`, `createProperty`, `uniquePropertyName` and the pure edit helpers
(see Web). Types resolve from `src/`; at runtime both apps load the tsup build in `dist/`
(CJS for the API, ESM for Vite), so run `pnpm build:shared` — the root `dev:*`/`build:*`
scripts already do — or `pnpm dev:shared` to rebuild on change.

Shape:

```ts
type PropertyType =
    | "text"
    | "number"
    | "select"
    | "multiSelect"
    | "checkbox"
    | "url"
    | "email"
    | "createdTime";

// Closed set of token keys, never a raw color. The web maps each key to a static,
// literal class string (Tailwind cannot see interpolated class names).
type OptionColor = "default" | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5";

type SelectOption = { id: string; name: string; color: OptionColor };

type NoteProperty = {
    id: string;
    name: string;
    type: PropertyType;
    value: string | number | boolean | string[] | null;
    options?: SelectOption[]; // select / multiSelect only; omitted otherwise
};
```

### Value semantics

"Empty" values are valid everywhere — a freshly added property must pass validation.

| Type          | Valid `value`                              | Default when added | Editor                             |
| ------------- | ------------------------------------------ | ------------------ | ---------------------------------- |
| `text`        | `string`                                   | `""`               | `Input`                            |
| `number`      | finite `number` \| `null`                  | `null`             | `Input type="number"`              |
| `select`      | option id in `options` \| `null`           | `null`             | `Popover` option picker            |
| `multiSelect` | `string[]`, each an option id in `options` | `[]`               | `Popover` + `Checkbox` list        |
| `checkbox`    | `boolean`                                  | `false`            | shadcn `Checkbox`                  |
| `url`         | `""` \| valid URL                          | `""`               | `Input`                            |
| `email`       | `""` \| valid email                        | `""`               | `Input`                            |
| `createdTime` | `null` (never stored)                      | `null`             | read-only `note.createdAt`         |

`createdTime` stores no value — it renders `note.createdAt`, so it can still be added,
reordered, and removed like any other property.

### Integrity rules

- **Names:** trimmed, non-empty, ≤ 100 chars, unique per note (case-insensitive).
- **Limits:** ≤ 50 properties per note, ≤ 100 options per property, option name ≤ 100
  chars, text/url/email value ≤ 2000 chars. (The API accepts 50 MB bodies; these caps keep
  one note's `jsonb` bounded.)
- **Deleting an option** also removes its id from the property's `value` (`select` →
  `null`, `multiSelect` → filtered).
- **Changing type** resets `value` to the new type's default. `options` are kept when
  switching between `select` ↔ `multiSelect` (a `select` value becomes `[id]`; a
  `multiSelect` value becomes its first id or `null`) and dropped otherwise.

## Backend

### Migration

1. **Drop `Edge` first, in its own migration.** The `Edge` table exists in the DB
   (migration `20260822060934_adding_note_edges`) but was already removed from
   `schema.prisma`. It is being retired: sub-notes will use a self-referential
   `Note.parentNoteId` instead (separate feature, see Scope). Give the drop its own
   migration so it is not buried inside the properties one and can be reviewed and rolled
   out on its own:
    - Check for data before dropping: `SELECT count(*) FROM "Edge";` on every environment.
      If any rows matter, export them first — the drop is irreversible.
    - With `schema.prisma` unchanged, run
      `pnpm --filter @sync-notes/api exec prisma migrate dev --create-only --name drop_note_edges`.
      Read the SQL: it must contain only the `Edge` foreign-key drops and `DROP TABLE "Edge"`.
      Then apply it with `prisma migrate dev`.
    - Remove the dead `Edge` code in the same commit:
        - `apps/api/src/notes/dto/sync-changes.dto.ts` — drop `'edge'` from
          `changeEntityType` (`@IsIn` and the type).
        - `apps/web/src/types/entities/ChangeRecord.ts` — drop `"edge"` from
          `ChangeEntityType`.
        - Delete `apps/web/src/types/entities/INodeEdge.ts`,
          `apps/web/src/api/nodeEdge.api.ts`, `apps/web/src/lib/factories/nodeEdge.factory.ts`.
        - `apps/web/src/lib/query-keys.ts` — remove `nodeEdgesAll` / `nodeEdgeOfNote`.

2. Add to `Note`:
    ```prisma
    properties Json @default("[]")
    ```
3. `pnpm --filter @sync-notes/api exec prisma migrate dev --name add_note_properties`
   (then `prisma generate`). Read the generated SQL: it must contain only the
   `ADD COLUMN "properties" JSONB NOT NULL DEFAULT '[]'` — if `Edge` statements appear,
   step 1 was not applied.

### `UpdateNoteDto`

It re-declares `title`, `content`, `searchContent`, `updatedAt` and `isDeleted` without
`@IsOptional()`, while the client PATCHes title and content separately. Whether those
partial PATCHes currently pass depends on `PartialType`'s inherited `@IsOptional` metadata
surviving the re-declaration — **check with a curl first** (`PATCH /notes/:id` with only
`{ id, updatedAt, properties: [] }`). Either way, remove the re-declarations (keep only
`id`) so the DTO is genuinely `PartialType(BaseNoteDto)`.

### DTOs

- **New** `apps/api/src/notes/dto/note-property.dto.ts`:
    - `SelectOptionDto`: `id` `@IsUUID`; `name` `@IsString` `@IsNotEmpty` `@MaxLength(100)`;
      `color` `@IsIn([...OPTION_COLORS])`.
    - `NotePropertyDto`: `id` `@IsUUID`; `name` `@IsString` `@IsNotEmpty` `@MaxLength(100)`;
      `type` `@IsIn([...PROPERTY_TYPES])`; `options` `@IsOptional()` `@IsArray()`
      `@ArrayMaxSize(100)` `@ValidateNested({ each: true })` `@Type(() => SelectOptionDto)`.
    - `value`: **one custom constraint**, `@Validate(PropertyValueConstraint)`, that switches
      on `args.object.type` and applies the "Valid `value`" column above (using
      class-validator's `isEmail`/`isURL`/`isUUID` functions). Do **not** stack
      `@ValidateIf` per type — `@ValidateIf` gates every validator on the property, so a
      single false condition skips them all. The constraint must accept `null` itself
      where allowed — don't add `@IsOptional()`, which would also let `undefined` through.
    - The same constraint (or a class-level one on the array) checks that `select`/
      `multiSelect` values reference ids present in `options`, that `options` is absent for
      other types, and that names are unique.
- `base-note.dto.ts`: add `@IsOptional() @IsArray() @ArrayMaxSize(50)
  @ValidateNested({ each: true }) @Type(() => NotePropertyDto) properties?: NotePropertyDto[]`.
- `create-note.dto.ts`: inherits.
- `update-note.dto.ts`: inherits via `PartialType`; when present, the whole array replaces
  the stored one (client sends the full array).

> `ValidationPipe` runs with `whitelist: true` — every property field (`id`, `name`, `type`,
> `value`, `options`, option `id`/`name`/`color`) must carry a decorator or it is silently
> stripped.

### Service

- Prisma's `Json` input wants plain JSON, not class instances. One mapper,
  `apps/api/src/notes/utils/properties-json.ts` →
  `toPropertiesJson(props): Prisma.InputJsonArray`, builds plain
  objects (omitting `options` when absent — `exactOptionalPropertyTypes`). Use it in
  `create`, `update` and the sync path instead of spreading `properties` raw. No `as any`.
- `create`: rely on the DB default when `properties` is absent.
- `findAll` / `findOne`: no change — they return full rows.

### Sync path

`SyncService.processSyncChanges` builds DTOs with `plainToInstance(...)` on
`JSON.parse(change.payload)` and **never validates them** — the global `ValidationPipe`
only sees `payload` as a string. Without a fix, any JSON of any size lands in
`Note.properties`. Change it to:

```ts
const noteDto = plainToInstance(CreateNoteDto /* or UpdateNoteDto */, payload);
await validateOrReject(noteDto, { whitelist: true, forbidUnknownValues: true });
```

A rejected record must be reported back as failed (like the existing per-change
`try/catch`), not abort the whole transaction. Apply the same to folder payloads while
there.

## Endpoints

No new endpoints — `properties` is just another `Note` column.

| Endpoint                   | Change                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `POST /notes`              | Body `CreateNoteDto` now includes optional `properties` (defaults `[]`). Returns full `Note`.     |
| `GET /notes/:id`           | Returns full `Note`, now including `properties`.                                                  |
| `PATCH /notes/:id`         | Body `UpdateNoteDto` is partial; when `properties` is present it replaces the whole array.        |
| `GET /sidebar`             | **v1: unchanged** — keep `properties` out of the `select` to avoid parsing cost on the note list. |
| `GET /notes/search?query=` | Unchanged (no `properties`).                                                                      |
| `POST /notes/sync/changes` | Carries `properties` once `BaseNoteDto` does, **and** payloads are now validated (see above).    |

## Web

### Types & data layer

- Types, constants, validation and edit helpers come from `@sync-notes/shared`
  (already a web dependency): `addProperty`, `createProperty`, `uniquePropertyName`,
  `renameProperty`, `changePropertyType`, `setPropertyValue`, `moveProperty`,
  `removeProperty`, `addOption`, `updateOption`, `removeOption` (also cleans values).
  UI components call only these. Use `propertyValueError` to flag invalid input before
  saving, so the UI and the API apply identical rules.
- **New** `apps/web/src/lib/note-property-ui.ts` — web-only presentation: label/icon map
  per `PropertyType`, and a static `OPTION_COLOR_CLASSES: Record<OptionColor, string>` of
  literal class strings.
- `apps/web/src/types/entities/Note.ts` — add `properties: NoteProperty[]`.
- `apps/web/src/lib/factories/notes.factory.ts` — `createNewNote()` defaults `properties: []`.
- `apps/web/src/api/notes.api.ts` — no change (`Partial<Note>` already flows through).
- `apps/web/src/lib/query-keys.ts` — no change.

### UI (new components under `apps/web/src/routes/_auth/notes/-components/`)

- `NoteProperties.tsx` — ordered property rows + "+ Add property" button.
- `PropertyRow.tsx` — inline name input (empty/duplicate names revert on blur), the value
  editor, row menu (change type / move up / move down / delete).
- `PropertyValueEditor.tsx` — one editor per type. URL/email save only valid values and show
  their error after the first blur (`aria-invalid` + `aria-describedby` only while shown).
- `AddPropertyMenu.tsx` — `DropdownMenu` of the 8 types; appends a `NoteProperty` with
  `createProperty(id, uniquePropertyName(properties, label), type)` ("Text", "Text 2", …).
- `SelectPropertyEditor.tsx` — **one** `Popover` picker for both `select` and
  `multiSelect` (shadcn `Select` can't create options inline, so it isn't used): search,
  create on Enter (IME-safe, via `isCommitEnter` in `src/lib/keyboard.ts`), pick, and a
  per-option menu to rename, recolor and delete.
- Mount `<NoteProperties key={noteId} />` in `noteId.tsx` between the title input and the
  "Last updated" line. The `key` matters: inputs are uncontrolled while typing, and without
  it switching notes shows the previous note's values (the title input uses the same trick).
- **Layout:** the editor wrapper is `h-[80%]` inside an `overflow-hidden` column, so a long
  property list pushes the editor's bottom off-screen. Make the editor wrapper
  `flex-1 min-h-0` and give the properties block a max height with its own scroll.

Overlays follow the rules in `apps/web/AGENTS.md` (`DropdownMenu` for the type list and row
menu, `Popover` for the option editors; never conditionally unmount the Radix root).

### Autosave

Reuse `useNoteMutations().updateNoteMutation`. Property edits send
`{ id, properties: NoteProperty[], updatedAt }`, and the existing optimistic `...patch`
spread replaces the array.

Because every save sends the **whole array**, a save must never use a snapshot from an
earlier edit:

1. Each edit applies its helper to the **current** query-cache array and writes the result
   to the cache immediately (`queryClient.setQueryData`), so the UI and later edits see it.
2. The network save — debounced for text/number/url/email, immediate for
   checkbox/select/structure changes — reads `properties` from the cache **when it fires**,
   not from a value captured at keystroke time.
3. An immediate save does **not** cancel a pending debounced one: that one fires later and
   re-sends the same latest array — redundant, never stale.
4. A pending save is flushed, not dropped, on unmount/note switch: `useDebouncedCallback`
   now runs a pending call in its cleanup, which also stops losing the last ≤ 500 ms of
   title/content edits.

Implemented in `-hooks/useNoteProperties.ts`. Saves go through the page's own
`updateNoteMutation.mutate` (passed as `save`), so the header's saving/error indicator
covers property edits too.

Cross-device conflicts stay last-writer-wins on the whole array in v1 (same as `content`).

## Verify

```sh
pnpm --filter @sync-notes/api exec prisma migrate dev --create-only --name drop_note_edges  # review SQL, then apply
pnpm --filter @sync-notes/api exec prisma migrate dev
pnpm --filter @sync-notes/api exec prisma migrate dev --name add_note_properties
pnpm --filter @sync-notes/api exec prisma generate
pnpm typecheck
pnpm lint
pnpm --filter @sync-notes/web build   # required once Tailwind classes are touched
```

The API Jest suite fails pre-existing, so check the API by hand:

- `PATCH /notes/:id` with only `properties` → 200.
- One PATCH per type with its default value (`""` url/email, `null` number/select,
  `null` createdTime) → 200.
- Invalid values (`"abc"` email, `"x"` number, select id not in `options`, duplicate names,
  51 properties) → 400.
- An unknown key inside a property → stripped, not stored.
- `POST /notes/sync/changes` with a note payload carrying invalid `properties` → that record
  is rejected, others in the batch still apply.
- In the UI: add one of each type, switch notes and back, edit two properties within
  500 ms, navigate away mid-debounce — every edit survives a reload.

## Decisions

- **D1** Per-note properties stored as one JSON array — no shared schema in v1.
- **D2** Stored on `Note.properties`, separate from Lexical `content` (not a node type).
- **D3** `createdTime` is derived from `note.createdAt`, never stored as a value.
- **D4** Select options live on the property entry (`options`); a future folder-level
  "database" schema would lift them out.
- **D5** Empty values are valid for every type; validation never blocks adding a property.
- **D6** Value validation is one type-switching custom constraint, not per-type
  `@ValidateIf`.
- **D7** Sync payloads are validated with the same DTOs as REST.
- **D8** Whole-array replace with last-writer-wins; saves always read the latest cached array.
- **D9** Option colors are a closed set of token keys, mapped to static classes on the web.
- **D10** The `Edge` table is dropped (own migration, before properties); sub-notes will use
  `Note.parentNoteId` in a separate feature rather than an edge table.
- **D11** Property types, rules and edit helpers live in `@sync-notes/shared` (built with
  tsup to CJS + ESM); DTO decorators and the Prisma mapper stay in the API.
