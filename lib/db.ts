import { Pool, type PoolClient } from "pg";
import { users } from "./model";
const state = globalThis as typeof globalThis & {
  docsPool?: Pool;
  docsReady?: Promise<void>;
};
export const db = (state.docsPool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
  connectionTimeoutMillis: 12000,
}));
export async function transaction<T>(fn: (c: PoolClient) => Promise<T>) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const value = await fn(c);
    await c.query("COMMIT");
    return value;
  } catch (error) {
    await c.query("ROLLBACK");
    throw error;
  } finally {
    c.release();
  }
}
const launch = `<h1>Q1 Product Launch Plan</h1><p>Our goal is to bring the new team workspace to <strong>500 active teams</strong> by March 31. We’ll start with a private beta and expand as support volume stabilizes.</p>
<h2>Launch milestones</h2><ol><li><p><strong>January</strong> — Invite 25 design partners to the beta.</p></li><li><p><strong>February</strong> — Publish the migration guide and open the waitlist.</p></li><li><p><strong>March</strong> — Roll out to all teams in three waves.</p></li></ol>
<h2>Before we go live</h2><ul><li><p>Alice to finalize pricing and customer messaging.</p></li><li><p>Bob to review dashboard alerts and rollback steps.</p></li></ul><p><em>Next review — Friday at 10 AM with Product and Engineering.</em></p>`;
const notes = `<h1>Engineering Onboarding Notes</h1><p>Welcome to the team! Your first week is about learning how a change moves from a local branch to production.</p><h2>Day one</h2><ul><li><p>Ask your mentor for repository and staging access.</p></li><li><p>Follow the README to start the app and run the test suite.</p></li></ul><h2>Your first pull request</h2><p>Pick a ticket marked <strong>good first issue</strong>. Pair with Bob to write a regression test, then request a review from the team.</p>`;
export function ensureDatabaseReady() {
  if (!process.env.DATABASE_URL) throw new Error("Missing DATABASE_URL");
  return (state.docsReady ??= transaction(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(428109717)");
    await c.query(`CREATE TABLE IF NOT EXISTS users(id text PRIMARY KEY,name text,email text UNIQUE,avatar_color text);
CREATE TABLE IF NOT EXISTS documents(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,content text NOT NULL DEFAULT '',owner_id text NOT NULL REFERENCES users(id),created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS document_shares(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,user_id text NOT NULL REFERENCES users(id),role text NOT NULL CHECK(role IN ('viewer','editor')),created_at timestamptz DEFAULT now(),UNIQUE(document_id,user_id))`);
    for (const u of users)
      await c.query(
        "INSERT INTO users(id,name,email,avatar_color) VALUES($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING",
        [u.id, u.name, u.email, u.avatar_color],
      );
    if ((await c.query("SELECT 1 FROM documents LIMIT 1")).rowCount) return;
    for (const [title, body, owner, other, role] of [
      ["Q1 Product Launch Plan", launch, "user-alice", "user-bob", "editor"],
      [
        "Engineering Onboarding Notes",
        notes,
        "user-bob",
        "user-alice",
        "viewer",
      ],
    ]) {
      const doc = await c.query(
        "INSERT INTO documents(title,content,owner_id) VALUES($1,$2,$3) RETURNING id",
        [title, body, owner],
      );
      await c.query(
        "INSERT INTO document_shares(document_id,user_id,role) VALUES($1,$2,$3)",
        [doc.rows[0].id, other, role],
      );
    }
  }).catch((error) => {
    state.docsReady = undefined;
    throw error;
  }));
}
