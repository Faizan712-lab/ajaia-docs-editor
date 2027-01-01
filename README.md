# Ajaia Docs

Ajaia Docs is a small shared document editor. Create a document, invite a collaborator, then switch accounts to see what that person can read or edit.

[Live deployment](https://ajaia-docs-editor-beta.vercel.app) · [GitHub repository](https://github.com/Faizan712-lab/ajaia-docs-editor) · [Reviewer walkthrough](SUBMISSION.md)

## Try the demo

Open the account switcher in the top bar. A new browser starts as Alice. The app remembers the selection in `localStorage` and sends the active ID in the `x-user-id` header on every API request. Switching accounts reloads the dashboard or checks access to the open document.

| Account | Email | Starting access |
| --- | --- | --- |
| Alice Chen | alice@ajaia.demo | Owns Q1 Product Launch Plan and can view Engineering Onboarding Notes |
| Bob Patel | bob@ajaia.demo | Owns Engineering Onboarding Notes and can edit Q1 Product Launch Plan |
| Maya Lin | maya@ajaia.demo | Starts with no documents or shares |

Anyone can select a demo identity. Use sample text only. Changes persist in the shared Supabase Postgres database.

![Alice's dashboard with one owned and one shared document](screenshots/dashboard.png)

## What works

- Create, open, rename and delete documents. Search by title across both dashboard sections. Each card previews the first two lines of saved text or shows "Empty document".
- Edit titles and format text with Tiptap. The toolbar supports three heading levels, bold, italic, underline, ordered and unordered lists, undo and redo.
- Autosave runs one second after the last edit. **Save** writes immediately. If another writer saved first, copy your changes before reloading.
- Import a non-empty `.txt` or `.md` file up to **2 MB**. The browser and server check the extension and size. The server escapes plain text, parses Markdown and sanitizes the HTML before saving.
- Owners can add, change and remove collaborators. Editors can change the title and body. Viewers get a read-only editor. The API checks permissions independently of the controls on screen.
- Anyone who can read a document can use **Export as .md**. The download includes the current editor contents, even while a save is pending.

## Run locally

Use Node.js 22 and npm. Create a Supabase project for your local copy and get its Postgres transaction pooler connection string on port 6543.

```sh
git clone https://github.com/Faizan712-lab/ajaia-docs-editor.git
cd ajaia-docs-editor
npm install
cp .env.example .env.local
```

In PowerShell, use `Copy-Item .env.example .env.local` for the copy step. Set `DATABASE_URL` in `.env.local` to your connection string. Keep this file out of Git.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). The first API request creates missing tables, inserts missing demo users and adds both starter documents if the documents table is empty. The database user needs permission to create tables. You can run `npm run check-db` to initialize the same database and print row counts.

## Verify the build

```sh
npm test
npm run lint
npm run build
```

All 16 Vitest tests pass. The three files under `tests/` cover permissions, file validation, HTML sanitization, preview extraction and Markdown export. The unit tests run without a database.

## Scope and next steps

I left out sign-in, Word imports and simultaneous text merging. With another 2 to 4 hours, I would add a side-by-side conflict view and a browser test that saves competing edits from two tabs. See [Architecture](ARCHITECTURE.md) for the save path and [AI workflow](AI_WORKFLOW.md) for how I checked the implementation.
