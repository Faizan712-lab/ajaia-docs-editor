"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  Check,
  ChevronDown,
  Search,
  Plus,
  Upload,
  Users,
  FileText,
  Ellipsis,
  Pencil,
  Trash2,
  UserPlus,
  ArrowUpRight,
  LockKeyhole,
  X,
  Clock3,
  Eye,
} from "lucide-react";
import { users, User, Doc, FullDoc, fileError } from "../lib/model";
import Editor from "./editor";
type Card = Doc & { preview: string };

export function client(user: User) {
  return async function request<T>(
    path = "",
    method = "GET",
    data?: object,
  ): Promise<T> {
    const res = await fetch("/api/docs" + path, {
      method,
      headers: { "x-user-id": user.id },
      body: data instanceof FormData ? data : JSON.stringify(data),
      cache: "no-store",
    });
    const body = await res.json();
    if (!res.ok) throw Error(body.error);
    return body;
  };
}
function Avatar({ user }: { user: User }) {
  return (
    <span className="avatar" style={{ background: user.avatar_color }}>
      {user.name
        .split(" ")
        .map((s) => s[0])
        .join("")}
    </span>
  );
}
export function Account({
  user,
  choose,
}: {
  user: User;
  choose: (u: User) => void;
}) {
  return (
    <details className="relative account">
      <summary>
        <Avatar user={user} />
        <span className="identity">
          {user.name}
          <small>{user.email}</small>
        </span>
        <ChevronDown size={16} />
      </summary>
      <div className="popup">
        <small>Switch account</small>
        {users.map((u) => (
          <button
            key={u.id}
            onClick={(e) => {
              e.currentTarget.closest("details")!.open = false;
              choose(u);
            }}
          >
            <Avatar user={u} />
            <span>
              {u.name}
              <small>{u.email}</small>
            </span>
            {u.id === user.id && <Check size={16} />}
          </button>
        ))}
      </div>
    </details>
  );
}
export default function Workspace({ id }: { id?: string }) {
  const [user, set] = useState<User>();
  useEffect(() => {
    const restore = () =>
      set(
        users.find((u) => u.id === localStorage.getItem("ajaia-user")) ||
          users[0],
      );
    restore();
    function outside(e: Event) {
      document.querySelectorAll("details[open]").forEach((el) => {
        if (!el.contains(e.target as Node)) el.removeAttribute("open");
      });
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape")
        document.querySelectorAll("details").forEach((d) => (d.open = false));
    }

    document.addEventListener("click", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return user ? (
    <Session
      key={user.id}
      user={user}
      id={id}
      choose={(u) => {
        set(u);
        localStorage.setItem("ajaia-user", u.id);
      }}
    />
  ) : null;
}
type Modal =
  { type: "Import File" } | { type: "Rename" | "Delete" | "Share"; doc: Doc };
function Session({
  user,
  id,
  choose,
}: {
  user: User;
  id?: string;
  choose: (u: User) => void;
}) {
  const [docs, setDocs] = useState<Card[]>(),
    [doc, setDoc] = useState<FullDoc>(),
    [error, fail] = useState(""),
    [modal, show] = useState<Modal>(),
    [q, search] = useState(""),
    [version, refresh] = useState(0),
    [busy, start] = useState(false);
  const router = useRouter();
  const request = client(user);
  useEffect(() => {
    let current = true;
    const api = client(user);
    const task = id
      ? api<FullDoc>("/" + id).then((d) => current && setDoc(d))
      : api<Card[]>().then((d) => current && setDocs(d));
    task.catch((e) => current && fail(e.message));
    return () => {
      current = false;
    };
  }, [user, id, version]);
  async function create() {
    start(true);
    try {
      router.push("/docs/" + (await request<Doc>("", "POST")).id);
    } catch (e) {
      fail((e as Error).message);
      start(false);
    }
  }
  const account = <Account user={user} choose={choose} />;
  const denied = error === "Access denied";
  return (
    <>
      {id && doc && !denied ? (
        <Editor
          user={user}
          choose={choose}
          doc={doc}
          share={(d) => show({ type: "Share", doc: d })}
          deny={() => fail("Access denied")}
        />
      ) : (
        <>
          <header>
            <div className="nav">
              <Link className="brand" href="/">
                <Logo />
                Ajaia Docs
              </Link>
              {!id && (
                <label className="search">
                  <Search size={18} />
                  <input
                    type="search"
                    placeholder="Search documents..."
                    aria-label="Search documents"
                    value={q}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
              )}
              {account}
            </div>
          </header>
          {error ? (
            <div className="empty">
              <LockKeyhole />
              <h2>{error}</h2>
              <Link href="/">Back to dashboard</Link>
            </div>
          ) : !docs ? (
            <p className="empty">Loading…</p>
          ) : (
            <main className="dashboard">
              <div className="heading">
                <h1>Documents</h1>
                <div className="flex gap-3">
                  <button
                    className="btn"
                    onClick={() => show({ type: "Import File" })}
                  >
                    <Upload />
                    Import File
                  </button>
                  <button
                    className="btn primary"
                    disabled={busy}
                    onClick={create}
                  >
                    <Plus />
                    New Document
                  </button>
                </div>
              </div>
              {[true, false].map((mine) => {
                const list = docs.filter(
                  (d) =>
                    (d.role === "owner") === mine &&
                    d.title.toLowerCase().includes(q.trim().toLowerCase()),
                );
                return (
                  <section key={String(mine)}>
                    <h2>
                      {mine ? <FileText /> : <Users />}
                      {mine ? "My Documents" : "Shared With Me"}
                      <span className="count">{list.length}</span>
                    </h2>
                    {!list.length && (
                      <div className="placeholder">
                        {q
                          ? "No matching documents"
                          : mine
                            ? "Create or import your first document."
                            : "No documents shared with you yet."}
                      </div>
                    )}
                    {list.map((d) => (
                      <article key={d.id}>
                        <div className="info">
                          <div className="titleLine">
                            <Link href={"/docs/" + d.id}>{d.title}</Link>
                            {!mine && (
                              <span className={"role " + d.role}>
                                {d.role === "editor" ? <Pencil /> : <Eye />}
                                {d.role}
                              </span>
                            )}
                          </div>
                          <p className="preview">
                            {d.preview || <span>Empty document</span>}
                          </p>
                          <div className="metadata">
                            <span>
                              <Clock3 />
                              Updated {dateLabel(d.updated_at)}
                            </span>
                            <i />
                            {mine ? (
                              <span>
                                <Users />
                                {d.shares
                                  ? "Shared with " + d.shares
                                  : "Private"}
                              </span>
                            ) : (
                              <span>
                                {users.find((u) => u.id === d.owner_id) && (
                                  <Avatar
                                    user={users.find(
                                      (u) => u.id === d.owner_id,
                                    )!}
                                  />
                                )}{" "}
                                {d.owner}
                              </span>
                            )}
                          </div>
                        </div>
                        {mine ? (
                          <div className="actions">
                            <button
                              className="btn"
                              onClick={() => show({ type: "Share", doc: d })}
                            >
                              <UserPlus />
                              Share
                            </button>
                            <details className="relative">
                              <summary aria-label="Document options">
                                <Ellipsis />
                              </summary>
                              <div className="popup">
                                <button
                                  onClick={() =>
                                    show({ type: "Rename", doc: d })
                                  }
                                >
                                  <Pencil />
                                  Rename
                                </button>
                                <button
                                  className="danger"
                                  onClick={() =>
                                    show({ type: "Delete", doc: d })
                                  }
                                >
                                  <Trash2 />
                                  Delete
                                </button>
                              </div>
                            </details>
                          </div>
                        ) : (
                          <ArrowUpRight className="openIcon" />
                        )}
                      </article>
                    ))}
                  </section>
                );
              })}
            </main>
          )}
        </>
      )}
      {modal && (
        <Dialog
          modal={modal}
          user={user}
          close={() => {
            show(undefined);
            if (!id) refresh((x) => x + 1);
          }}
        />
      )}
    </>
  );
}
function dateLabel(value: string) {
  const date = new Date(value);
  return (
    date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) +
    " at " +
    date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
  );
}
export function Logo() {
  return (
    <svg width="30" height="34" viewBox="0 0 30 34" fill="none">
      <path
        fill="#3565ef"
        d="M2 5Q2 1 6 1H18L28 11V29Q28 33 24 33H6Q2 33 2 29Z"
      />
      <path fill="#aac6ff" d="M18 1V8Q18 11 21 11H28Z" />
      <path
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        d="M9 16H21M9 21H21M9 26H16"
      />
    </svg>
  );
}
type Share = { user_id: string; role: string };
function Dialog({
  modal,
  user,
  close,
}: {
  modal: Modal;
  user: User;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { type } = modal,
    doc = "doc" in modal ? modal.doc : undefined,
    path = "/" + doc?.id;
  const [list, set] = useState<Share[]>(),
    [error, fail] = useState(""),
    [busy, start] = useState(false);
  const router = useRouter();
  const request = client(user);
  useEffect(() => {
    ref.current?.showModal();
    if (type === "Share")
      client(user)<Share[]>(path + "/shares")
        .then(set)
        .catch((e) => fail(e.message));
  }, [type, user, path]);
  async function run(fn: () => Promise<void>) {
    start(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      start(false);
    }
  }
  function update(user_id: string, role?: string) {
    return run(async () =>
      set(
        await request<Share[]>(path + "/shares", role ? "POST" : "DELETE", {
          user_id,
          role,
        }),
      ),
    );
  }
  const options = users.filter(
    (u) => u.id !== user.id && !list?.some((s) => s.user_id === u.id),
  );
  const roles = (
    <>
      <option value="viewer">Viewer</option>
      <option value="editor">Editor</option>
    </>
  );
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody">
        <div className="flex items-center justify-between">
          <h2>
            {type}
            {type === "Delete"
              ? " document?"
              : type === "Share"
                ? " document"
                : ""}
          </h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {type === "Share" ? (
          <>
            <p>{doc?.title}</p>
            {list && !!options.length && (
              <form
                className="invite"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  update(String(data.get("person")), String(data.get("role")));
                }}
              >
                <select aria-label="Person" name="person">
                  {options.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <select aria-label="Access" name="role">
                  {roles}
                </select>
                <button disabled={busy} className="btn primary">
                  Add
                </button>
              </form>
            )}
            {list?.map((s) => {
              const u = users.find((u) => u.id === s.user_id)!;
              return (
                <div className="person" key={u.id}>
                  <span>
                    {u.name}
                    <small>{u.email}</small>
                  </span>
                  <select
                    disabled={busy}
                    aria-label={u.name + " role"}
                    value={s.role}
                    onChange={(e) => update(u.id, e.target.value)}
                  >
                    {roles}
                  </select>
                  <button
                    className="danger"
                    disabled={busy}
                    onClick={() => update(u.id)}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
            {list?.length === 0 && <small>Only you have access.</small>}
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              run(async () => {
                if (type === "Import File") {
                  const file = data.get("file") as File;
                  const error = fileError(file);
                  if (error) throw Error(error);
                  router.push(
                    "/docs/" + (await request<Doc>("", "POST", data)).id,
                  );
                  return;
                }
                await request(path, type === "Delete" ? "DELETE" : "PATCH", {
                  title: data.get("title"),
                });
                close();
              });
            }}
          >
            {type === "Import File" ? (
              <>
                <p>Supported formats: .txt and .md (max 2 MB)</p>
                <input
                  name="file"
                  type="file"
                  required
                  accept=".md,.txt"
                  onChange={(e) =>
                    fail(
                      e.target.files?.length
                        ? fileError(e.target.files[0]) || ""
                        : "",
                    )
                  }
                />
              </>
            ) : type === "Rename" ? (
              <input
                name="title"
                aria-label="Document title"
                required
                defaultValue={doc?.title}
              />
            ) : (
              <p>“{doc?.title}” will be permanently deleted for everyone.</p>
            )}
            <div className="flex justify-end gap-3 mt-6">
              <button type="button" className="btn" onClick={close}>
                Cancel
              </button>
              <button
                disabled={busy}
                className={"btn " + (type === "Delete" ? "red" : "primary")}
              >
                {type}
              </button>
            </div>
          </form>
        )}
        {error && (
          <p role="alert" className="danger">
            {error}
          </p>
        )}
      </div>
    </dialog>
  );
}
