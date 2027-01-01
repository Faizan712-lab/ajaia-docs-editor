import { previewText } from "../../../../lib/preview";
import { allowed, users } from "../../../../lib/model";
import { ensureDatabaseReady, transaction, db } from "../../../../lib/db";
import { clean, parseFile } from "../../../../lib/import";
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const denied = () => fail("Access denied", 403);
const select = `SELECT d.id,d.title,d.updated_at,d.owner_id,u.name AS owner,
CASE WHEN d.owner_id=$1 THEN 'owner' ELSE s.role END AS role,
(SELECT count(*)::int FROM document_shares WHERE document_id=d.id) AS shares`;
const from = ` FROM documents d JOIN users u ON u.id=d.owner_id LEFT JOIN document_shares s ON s.document_id=d.id AND s.user_id=$1`;
async function handle(
  req: Request,
  { params }: { params: Promise<{ path?: string[] }> },
) {
  const user = req.headers.get("x-user-id");
  if (!users.some((u) => u.id === user)) return denied();
  const { path = [] } = await params;
  const [id, sub] = path;
  const method = req.method;
  try {
    await ensureDatabaseReady();
    if (!id) {
      if (method === "GET")
        return Response.json(
          (
            await db.query(
              select +
                ",d.content" +
                from +
                " WHERE d.owner_id=$1 OR s.role IS NOT NULL ORDER BY d.updated_at DESC",
              [user],
            )
          ).rows.map(({ content, ...doc }) => ({
            ...doc,
            preview: previewText(content),
          })),
        );
      if (method !== "POST") return fail("Unsupported method", 405);
      let title = "Untitled document",
        content = "";
      if (req.headers.get("content-type")?.includes("multipart/form-data")) {
        try {
          const file = (await req.formData()).get("file");
          if (!(file instanceof File)) return fail("Select a file.");
          ({ title, content } = await parseFile(file));
        } catch (e) {
          return fail(e instanceof Error ? e.message : "Could not read file.");
        }
      }
      return Response.json(
        (
          await db.query(
            "INSERT INTO documents(title,content,owner_id) VALUES($1,$2,$3) RETURNING id",
            [title, content, user],
          )
        ).rows[0],
        { status: 201 },
      );
    }
    if (
      !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) ||
      path.length > 2 ||
      (sub && sub !== "shares")
    )
      return denied();
    const data =
      method === "PATCH" || method === "POST" || (sub && method === "DELETE")
        ? await req.json().catch(() => null)
        : null;
    return await transaction(async (c) => {
      if (method !== "GET")
        await c.query("SELECT id FROM documents WHERE id=$1 FOR UPDATE", [id]);
      const doc = (
        await c.query(select + ",d.content" + from + " WHERE d.id=$2", [
          user,
          id,
        ])
      ).rows[0];
      if (
        !doc ||
        !allowed(
          doc.role,
          sub
            ? "share"
            : method === "GET"
              ? "read"
              : method === "DELETE"
                ? "delete"
                : "edit",
        )
      )
        return denied();
      if (sub) {
        if (method !== "GET") {
          if (
            !users.some((u) => u.id === data?.user_id) ||
            data.user_id === user
          )
            return fail("Invalid collaborator.");
          if (method === "DELETE")
            await c.query(
              "DELETE FROM document_shares WHERE document_id=$1 AND user_id=$2",
              [id, data.user_id],
            );
          else if (["editor", "viewer"].includes(data.role))
            await c.query(
              `INSERT INTO document_shares(document_id,user_id,role) VALUES($1,$2,$3) ON CONFLICT(document_id,user_id) DO UPDATE SET role=excluded.role`,
              [id, data.user_id, data.role],
            );
          else return fail("Invalid role.");
        }
        return Response.json(
          (
            await c.query(
              "SELECT user_id,role FROM document_shares WHERE document_id=$1 ORDER BY created_at",
              [id],
            )
          ).rows,
        );
      }
      if (method === "GET") return Response.json(doc);
      if (method === "DELETE") {
        await c.query("DELETE FROM documents WHERE id=$1", [id]);
        return Response.json({ ok: true });
      }
      if (method !== "PATCH") return fail("Unsupported method", 405);
      if (
        !data ||
        typeof data !== "object" ||
        (!("title" in data) && !("content" in data))
      )
        return fail("No changes supplied.");
      if (
        "title" in data &&
        (typeof data.title !== "string" || !data.title.trim())
      )
        return fail("Enter a title.");
      if ("content" in data && typeof data.content !== "string")
        return fail("Invalid content.");
      if (data.updated_at && doc.updated_at.toISOString() !== data.updated_at)
        return fail(
          "Another user edited this document. Copy your changes before reloading.",
          409,
        );
      return Response.json(
        (
          await c.query(
            `UPDATE documents SET title=coalesce($2,title),content=coalesce($3,content),updated_at=clock_timestamp() WHERE id=$1 RETURNING updated_at`,
            [
              id,
              data.title?.trim(),
              data.content === undefined ? null : clean(data.content),
            ],
          )
        ).rows[0],
      );
    });
  } catch (error) {
    console.error(
      "Document request failed",
      error instanceof Error ? error.message : "unknown",
    );
    return fail("Could not complete the request. Please try again.", 500);
  }
}
export { handle as GET, handle as PATCH, handle as POST, handle as DELETE };
