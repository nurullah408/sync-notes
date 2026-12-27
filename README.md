<div align="center">

# SyncNotes

### A modern note-taking application built for connected ideas.

Organize your notes in folders, write rich-text content, and describe each
note with typed properties.

[Live Demo](https://syncnotes-app.noorullah.xyz) ·
[Report a Bug](https://github.com/nurullah408/sync-notes/issues) ·
[Request a Feature](https://github.com/nurullah408/sync-notes/issues)

![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)

</div>

---

## Features

### Rich-Text Editing

- Rich-text editor powered by Lexical
- Text formatting and structured content
- Code blocks with syntax highlighting and a language picker
- Automatic saving of note changes

### Note Properties

- Add typed properties to a note: text, number, select, multi-select,
  checkbox, URL, email and created time
- Saved automatically with the note

### Note Organization

- Organize notes using folders
- Create, update, and delete notes
- Responsive sidebar navigation

### Application Experience

- Optimistic UI updates
- Server-backed note persistence
- Authentication and protected routes

## Tech Stack

| Layer        | Technology              |
| ------------ | ----------------------- |
| Frontend     | React, TypeScript, Vite |
| Styling      | Tailwind CSS, shadcn/ui |
| Editor       | Lexical                 |
| Routing      | TanStack Router         |
| Server State | TanStack Query          |
| Client State | Zustand                 |
| Backend      | NestJS                  |
| ORM          | Prisma                  |
| Database     | PostgreSQL              |
| Monorepo     | pnpm Workspaces         |
| Deployment   | Vercel, Render          |

## Architecture

SyncNotes follows a client-server architecture.

```text
React Application
    |
    |-- TanStack Router
    |-- TanStack Query
    |-- Zustand
    |-- Lexical Editor
    |
    v
NestJS REST API
    |
    |-- Authentication
    |-- Notes & Folders
    |-- Users
    |
    v
Prisma ORM
    |
    v
PostgreSQL
```

## Project Structure

```text
sync-notes/
├── apps/
│   ├── web/         # React frontend
│   └── api/         # NestJS backend
├── packages/
│   ├── shared/      # Note-property domain code used by both apps
│   └── lexical/     # Editor types and helpers
├── e2e/             # Playwright end-to-end tests
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 22
- pnpm 11
- PostgreSQL (or Docker, to run the bundled one)

### Installation

```bash
git clone https://github.com/nurullah408/sync-notes.git
cd sync-notes
pnpm install
```

Create the two environment files:

- `apps/api/.env`: see the [API README](apps/api/README.md#environment)
- `apps/web/.env`: `VITE_BASE_URL=http://localhost:3000`

Start PostgreSQL, then generate the Prisma client and apply the migrations:

```bash
docker compose -f apps/api/docker-compose.yml up -d
pnpm --filter @sync-notes/api exec prisma generate
pnpm --filter @sync-notes/api exec prisma migrate deploy
```

Start the API and the web app in separate terminals:

```bash
pnpm dev:api:local   # http://localhost:3000
pnpm dev:web:local   # http://localhost:5173
```

## Roadmap

- [x] Rich-text note editor
- [x] Folder organization
- [x] Optimistic updates
- [x] Typed note properties
- [ ] Internal note linking
- [ ] Additional features under development

## Contributing

Contributions, suggestions, and bug reports are welcome.
Please open an issue to discuss proposed changes.
