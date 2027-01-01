import { Parser } from "htmlparser2";

const breaks = new Set([
  "p",
  "br",
  "div",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "pre",
  "hr",
]);

// Only the first two non-empty lines are sent to the dashboard.
export function previewText(html: string) {
  const lines: string[] = [];
  let line = "";
  let hidden = false;
  function flush() {
    const text = line.replace(/[\s\u200b]+/gu, " ").trim();
    if (text) lines.push(text);
    line = "";
    if (lines.length === 2) parser.pause();
  }
  const parser = new Parser({
    onopentag(name) {
      if (name === "script" || name === "style") hidden = true;
      if (breaks.has(name)) flush();
    },
    ontext(text) {
      if (hidden) return;
      line += text;
      if (line.length > 400) {
        line = line.replace(/\s+/gu, " ").trimStart();
        if (line.length > 400) {
          line = line.slice(0, 400) + "…";
          parser.pause();
        }
      }
    },
    onclosetag(name) {
      if (name === "script" || name === "style") hidden = false;
      if (breaks.has(name)) flush();
    },
  });
  parser.end(html);
  flush();
  return lines.slice(0, 2).join("\n");
}
