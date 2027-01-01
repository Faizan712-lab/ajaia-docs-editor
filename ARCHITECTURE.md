# Architecture

I used the 4 to 6 hour timebox to follow one document through its full lifecycle. A user should be able to import a file, edit it, save it, share it and open it as another person. I prioritized the cases where a mistake could lose an edit or give someone the wrong access.

## Request path

Next.js App Router keeps the TypeScript UI and API in one repository. Tailwind handles common layout rules, while `app/globals.css` defines the document canvas, toolbar and responsive layout.

1. `app/page.tsx` and `app/docs/[id]/page.tsx` render `app/workspace.tsx`. It reads the active demo account, attaches `x-user-id` and fetches the list or a single document.
2. `app/api/docs/[[...path]]/route.ts` handles collection, document and sharing requests. The list query filters by ownership or a matching share. `lib/preview.ts` extracts a short plain-text preview so the browser doesn't need every document body.
3. `app/editor.tsx` initializes Tiptap with `immediatelyRender: false`. Tiptap handles selection, nested lists, formatting commands and undo history. Implementing those directly on `contentEditable` would have taken most of the timebox.
4. After one second of inactivity or a manual save, the editor sends the title, HTML and last known `updated_at`. It queues edits made during a save. The API locks the row for writes, checks access and compares the supplied timestamp. A stale edit gets HTTP 409. The user can copy or export the draft before reloading.

## Database

`lib/db.ts` uses a small reusable `pg` pool and parameterized SQL. Supabase's transaction pooler on port 6543 can assign a different connection after each transaction. Queries use no named prepared statements or other session state. Three tables kept the SQL short enough to skip an ORM and a separate migration tool for the demo.

| Table | Responsibility |
| --- | --- |
| `users` | Text ID, display name, unique email and avatar color |
| `documents` | UUID, title, sanitized HTML, owner reference and creation/update timestamps |
| `document_shares` | UUID, document and user references, role and creation timestamp |

Ownership lives on the document. A unique `(document_id, user_id)` pair lets the owner update one collaborator's role in place. The database accepts only `viewer` and `editor` shares. Deleting a document cascades to its shares.

`ensureDatabaseReady()` caches the initialization promise per process. A transaction-scoped Postgres advisory lock serializes competing cold starts. Initialization creates missing tables, inserts users by ID and seeds the starter documents and shares only when the documents table is empty.

## Boundaries

- **Identity and permissions.** The switcher makes the demo easy to test without OAuth or passwords. A caller can choose any demo ID. The API resolves the role from Postgres, applies `allowed()` in `lib/model.ts` and returns HTTP 403 for unauthorized requests. Only owners can manage shares or delete. The UI also hides restricted actions and locks the viewer's editor. A public service handling private documents would need authenticated sessions.
- **File handling.** `lib/import.ts` escapes text, parses Markdown with `marked` and filters HTML with `sanitize-html`. The same allowlist applies to edited HTML on save. `lib/export.ts` uses Turndown in the browser and keeps underline as inline HTML. Supporting `.docx` would require separate parsing and fidelity checks.
- **Concurrency.** The timestamp check catches stale saves from the editor. Concurrent writers still need to reconcile differences themselves. Live cursors and automatic merging would require a different synchronization model, such as Yjs over WebSockets.

## Another 2 to 4 hours

I would keep the local draft on screen alongside the latest saved version after a 409. A two-tab browser test would verify that the second writer can recover their text without overwriting the first writer's changes.
