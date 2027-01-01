import assert from "node:assert/strict";
const url = "http://127.0.0.1:3142/api/docs";
async function call(user, path = "", method = "GET", body, status = 200) {
  const res = await fetch(url + path, {
    headers: { "x-user-id": "user-" + user },
    method,
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  assert.equal(
    res.status,
    status,
    method + " " + path + " by " + user + ": " + res.status,
  );
  return res.json();
}
const form = new FormData();
form.append(
  "file",
  new File(["# Check\n\n<script>evil()</script>"], "Verification.md"),
);
const { id } = await call("alice", "", "POST", form, 201);
const path = "/" + id,
  shares = path + "/shares";
try {
  const doc = await call("alice", path);
  assert.equal(doc.title, "Verification");
  assert.match(doc.content, /<h1>Check<\/h1>/);
  assert.ok(!doc.content.includes("evil"));
  await call("maya", path, "GET", undefined, 403);
  await call("maya", path, "PATCH", { title: "Denied" }, 403);
  await call("alice", shares, "POST", { user_id: "user-bob", role: "viewer" });
  assert.equal((await call("bob", path)).role, "viewer");
  await call("bob", path, "PATCH", { title: "Denied" }, 403);
  await call("alice", shares, "PATCH", { user_id: "user-bob", role: "editor" });
  await call("bob", path, "PATCH", {
    title: "Edited",
    updated_at: doc.updated_at,
  });
  await call(
    "alice",
    path,
    "PATCH",
    { title: "Old", updated_at: doc.updated_at },
    409,
  );
  await call("bob", shares, "GET", undefined, 403);
  await call(
    "bob",
    shares,
    "POST",
    { user_id: "user-maya", role: "editor" },
    403,
  );
  await call("bob", path, "DELETE", undefined, 403);
  await call("alice", shares, "DELETE", { user_id: "user-bob" });
  await call("bob", path, "GET", undefined, 403);
  assert.equal((await call("alice", path)).title, "Edited");
} finally {
  await call("alice", path, "DELETE");
}
console.log(
  "Import, editing, conflict detection, sharing, revocation and deletion passed.",
);
