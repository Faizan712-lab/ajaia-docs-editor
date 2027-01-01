# How I used AI

I used Gemini to plan the 4 to 6 hour timebox, troubleshoot the Supabase pooler setup and review the dashboard and editor. I used Codex (GPT-6.3 Astra) in VS Code to scaffold the app, implement the API and editor, and run the test and build checks after changes.

## Where it saved time

Codex connected the dashboard, document route and Postgres queries early. That gave me a working path to test with two accounts before spending time on styling. It also wired Tiptap commands to the toolbar and kept the active buttons in sync with the selection.

For tests, I used a table of roles and actions so each permission could be checked independently. Codex helped turn that table into Vitest cases and added import examples with script tags, event handlers and unsafe links.

## Decisions I changed or checked

- Codex initially put mountains and a hot-air balloon on the cards. I removed those illustrations. Two lines of plain text from the saved HTML make it easier to identify a document before opening it.
- I chose direct `pg` queries up front and ruled out Prisma migrations and named prepared statements. Vercel functions connect through Supabase's transaction pooler on port 6543, where the next transaction can use a different database connection.
- I checked the layout at 375px. The formatting controls need more room than the screen provides, so the toolbar scrolls horizontally within the page. I also added **Export as .md** so a viewer can take a copy and an editor can keep a draft.
- I inspected the live rows in the Supabase Table Editor. Bob had viewer access to the launch plan, which explained why his editing toolbar was missing. I restored his editor role, confirmed Alice could only view the onboarding notes and removed Maya's temporary access.

## Verification

All 16 tests passed with `npm test`. I ran `npm run lint` for ESLint and `npm run build` for the Next.js production build and TypeScript checks.

I checked the three Postgres tables after cleanup. Then I tested the account flows end to end on localhost and Vercel. Alice could open sharing settings, Bob could edit the launch plan, and switching to Maya on that same URL showed Access denied. Alice saw a locked editor on Bob's onboarding notes.

The local 375px Chrome check in `scripts/check-mobile.mjs` uses a temporary document. It checks the viewport width and header controls, reaches the end of the toolbar, and reads back Markdown downloads for all three roles. The script removes its document afterward.
