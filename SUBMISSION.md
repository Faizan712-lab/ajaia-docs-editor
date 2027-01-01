# Ajaia Docs submission

**Candidate** Faizan Zahoor

| Resource | Link |
| --- | --- |
| Live product | https://ajaia-docs-editor-beta.vercel.app |
| GitHub repository | https://github.com/Faizan712-lab/ajaia-docs-editor |
| Walkthrough video | https://www.loom.com/share/d0c9b8d72644487c90af6a5d81ce96d2 |
| Google Drive folder | https://drive.google.com/drive/folders/1r6jie1H76vDMnGHycoRP5Zw9sPWTlBN3?usp=drive_link |

## Quick review

The demo stores changes in a shared database. Use a new document for edits so the starter examples stay available for the next reviewer.

1. **Alice Chen.** Select Alice in the top bar. Open **Q1 Product Launch Plan** under My Documents. Choose **Share** and confirm Bob is an Editor. Close the dialog.
2. **Bob Patel.** Switch to Bob with the plan still open. The formatting toolbar and Save button are available. Only the owner can manage sharing.
3. **Maya Lin.** Switch to Maya on the same page. Expect **Access denied**. Follow **Back to dashboard** to see her empty workspace.
4. **Viewer access.** Switch back to Alice. Open **Engineering Onboarding Notes** under Shared With Me. Check the View only banner and try **Export as .md**. Open the downloaded file to check the headings and list.
5. **Import and save.** Return to the dashboard and choose **Import File**. Pick a non-empty `.md` or `.txt` file up to 2 MB. The editor opens with the filename as the title. Rename it, add a heading and wait for **Saved**. Reload to verify persistence. Make another edit and click **Save**.
6. **Test a new share.** Share the imported document with Maya as Editor. Switch to Maya, add a line and save. Switch back to Alice, check the line and remove Maya in **Share**. Use the dashboard's three-dot menu to delete only your test document.

## What works

The dashboard supports title search, two-line previews, creation, renaming and deletion. Tiptap provides formatting, undo and redo. Edits persist in Supabase Postgres through one-second autosave or manual saves. The API enforces document roles, validates imports and sanitizes HTML. All readers can export Markdown. All 16 Vitest tests pass.

## Scope and next steps

The demo uses selectable accounts. It leaves out real authentication, Word files and live multi-user merging. A stale save produces a conflict message. With another 2 to 4 hours I would show the saved copy beside the local draft and add a two-tab test for recovering changes.

## Google Drive folder contents

| Item | Contents |
| --- | --- |
| `ajaia-docs-editor-source.zip` | Source, lockfile, configuration, tests, scripts, documentation and screenshots. Supply your own database URL. |
| `README.md` | Local setup, demo accounts and verification commands |
| `ARCHITECTURE.md` | Data model, request flow and design decisions |
| `AI_WORKFLOW.md` | How I used AI and verified the results |
| `SUBMISSION.md` | This reviewer guide |
| `VIDEO_LINK.txt` | Walkthrough video link |
| `screenshots/` | `dashboard.png`, `editor.png` and `share-modal.png` at 1440 x 900 |
