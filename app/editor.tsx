"use client";
import {
  useEditor,
  EditorContent,
  useEditorState,
  type Editor as Tip,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import {
  ArrowLeft,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  Eye,
  UserPlus,
  CloudCheck,
  Download,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { FullDoc, User, Doc } from "../lib/model";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { client, Logo, Account } from "./workspace";

export default function Editor({
  doc,
  user,
  choose,
  share,
  deny,
}: {
  doc: FullDoc;
  user: User;
  choose: (u: User) => void;
  share: (d: Doc) => void;
  deny: () => void;
}) {
  const router = useRouter();
  const pending = useRef<(() => void) | null>(null);
  function leave(fn: () => void) {
    const d = draft.current;
    if (!d.dirty && !d.busy) return fn();
    pending.current = fn;
    void save();
  }
  const read = doc.role === "viewer";
  const [title, setTitle] = useState(doc.title),
    [status, setStatus] = useState("Saved"),
    [error, fail] = useState("");
  const draft = useRef({
    title: doc.title,
    content: doc.content,
    updated_at: doc.updated_at,
    dirty: false,
    busy: false,
    queued: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  });
  async function save() {
    const d = draft.current;
    clearTimeout(d.timer);
    if (d.busy) {
      d.queued = true;
      return;
    }
    if (!d.dirty || read) return;
    d.busy = true;
    d.dirty = false;
    setStatus("Saving...");
    fail("");
    try {
      const result = await client(user)<FullDoc>("/" + doc.id, "PATCH", {
        title: d.title.trim() || "Untitled document",
        content: d.content,
        updated_at: d.updated_at,
      });
      d.updated_at = result.updated_at;
      if (!d.dirty) {
        setStatus("Saved");
        d.title = d.title.trim() || "Untitled document";
        setTitle(d.title);
      }
    } catch (e) {
      d.dirty = true;
      pending.current = null;
      d.queued = false;
      setStatus("Save failed");
      const message = (e as Error).message;
      if (message === "Access denied") deny();
      else fail(message);
    } finally {
      d.busy = false;
      if (!d.dirty && pending.current) {
        pending.current();
        pending.current = null;
      }
      if (d.queued) {
        d.queued = false;
        void save();
      }
    }
  }
  function edit(change: { title?: string; content?: string }) {
    const d = draft.current;
    Object.assign(d, change);
    d.dirty = true;
    setStatus("Unsaved changes");
    clearTimeout(d.timer);
    d.timer = setTimeout(save, 1000);
  }
  useEffect(() => {
    const d = draft.current;
    function warn(e: BeforeUnloadEvent) {
      if (d.dirty || d.busy) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ underline: false, link: { openOnClick: false } }),
      Underline,
    ],
    immediatelyRender: false,
    editable: !read,
    content: doc.content,
    onUpdate: ({ editor }) => edit({ content: editor.getHTML() }),
  });
  async function download() {
    const html = editor?.getHTML() ?? doc.content;
    const { markdownFile } = await import("../lib/export");
    const file = markdownFile(title, html);
    const url = URL.createObjectURL(
      new Blob([file.markdown], { type: "text/markdown;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = file.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <header>
        <div className="editorNav">
          <Link
            onNavigate={(e) => {
              e.preventDefault();
              leave(() => router.push("/"));
            }}
            href="/"
            aria-label="Back to dashboard"
          >
            <ArrowLeft />
            <Logo />
          </Link>
          <input
            className="docTitle"
            value={title}
            aria-label="Document title"
            readOnly={read}
            onChange={(e) => {
              setTitle(e.target.value);
              edit({ title: e.target.value });
            }}
            onBlur={save}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
          <button className="btn export" onClick={download}>
            <Download /> Export as .md
          </button>
          {!read && (
            <>
              <span
                role="status"
                className={"pill " + (status === "Saved" ? "ok" : "")}
              >
                {status === "Saved" && <CloudCheck size={16} />}
                {status}
              </span>
              <button className="btn" onClick={save}>
                Save
              </button>
            </>
          )}
          {doc.role === "owner" && (
            <button
              className="btn primary"
              onClick={() => share({ ...doc, title })}
            >
              <UserPlus />
              Share
            </button>
          )}
          <Account user={user} choose={(u) => leave(() => choose(u))} />
        </div>
      </header>
      {read ? (
        <div className="view">
          <Eye size={17} />
          View only · You can read this document but can’t edit it.
        </div>
      ) : (
        editor && <Toolbar editor={editor} />
      )}
      {error && (
        <p className="danger text-center p-3" role="alert">
          {error}
        </p>
      )}
      <main className="paper">
        <EditorContent editor={editor} />
      </main>
    </>
  );
}
function Toolbar({ editor }: { editor: Tip }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      level: e.getAttributes("heading").level || 0,
      active: ["bold", "italic", "underline", "bulletList", "orderedList"].map(
        (m) => e.isActive(m),
      ),
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  return (
    <div className="toolbar">
      <div>
        <button
          title="Undo"
          disabled={!state.undo}
          onClick={() => chain().undo().run()}
        >
          <Undo2 />
        </button>
        <button
          title="Redo"
          disabled={!state.redo}
          onClick={() => chain().redo().run()}
        >
          <Redo2 />
        </button>
        <i />
        <select
          aria-label="Text style"
          value={state.level}
          onChange={(e) => {
            const level = Number(e.target.value) as 1 | 2 | 3;
            if (level) chain().setHeading({ level }).run();
            else chain().setParagraph().run();
          }}
        >
          {["Normal text", "Heading 1", "Heading 2", "Heading 3"].map(
            (name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ),
          )}
        </select>
        <i />
        {[Bold, Italic, UnderlineIcon, List, ListOrdered].map((Icon, i) => (
          <button
            key={i}
            title={
              ["Bold", "Italic", "Underline", "Bulleted list", "Numbered list"][
                i
              ]
            }
            aria-pressed={state.active[i]}
            onClick={() =>
              [
                () => chain().toggleBold(),
                () => chain().toggleItalic(),
                () => chain().toggleUnderline(),
                () => chain().toggleBulletList(),
                () => chain().toggleOrderedList(),
              ]
                [i]()
                .run()
            }
          >
            <Icon />
          </button>
        ))}
      </div>
    </div>
  );
}
