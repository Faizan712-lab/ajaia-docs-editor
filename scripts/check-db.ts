import { db, ensureDatabaseReady } from "../lib/db";
async function verify() {
  await Promise.all([ensureDatabaseReady(), ensureDatabaseReady()]);
  const { rows } = await db.query(
    `SELECT (SELECT count(*) FROM users WHERE id IN ('user-alice','user-bob','user-maya')) AS demo_users, (SELECT count(*) FROM documents) AS documents, (SELECT count(*) FROM document_shares) AS shares`,
  );
  console.log(rows[0]);
  if (Number(rows[0].demo_users) !== 3) throw Error("Missing demo users");
}
verify()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
