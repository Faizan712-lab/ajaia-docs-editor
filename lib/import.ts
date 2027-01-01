import { marked } from "marked";
import sanitize from "sanitize-html";
import { fileError } from "./model";
export function clean(html: string) {
  return sanitize(html, {
    allowedTags: [
      "p",
      "br",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "b",
      "strong",
      "em",
      "i",
      "u",
      "s",
      "del",
      "blockquote",
      "pre",
      "code",
      "hr",
      "a",
    ],
    allowedAttributes: { a: ["href"], ol: ["start"] },
    allowedSchemes: ["https", "http", "mailto"],
    allowProtocolRelative: false,
  });
}
export async function parseFile(file: File) {
  const error = fileError(file);
  if (error) throw new Error(error);
  const raw = (await file.text()).replaceAll("\0", "");
  if (!raw.trim()) throw new Error("This file is empty.");
  const html = /\.md$/i.test(file.name)
    ? marked.parse(raw, { async: false })
    : raw
        .split(/\r\n?|\n/)
        .map(
          (line) =>
            "<p>" +
            line
              .replaceAll("&", "&amp;")
              .replaceAll("<", "&lt;")
              .replaceAll(">", "&gt;") +
            "</p>",
        )
        .join("");
  const content = clean(html);
  if (!content.replace(/<[^>]*>/g, "").trim())
    throw new Error("No readable text found.");
  return {
    title:
      file.name.slice(0, file.name.lastIndexOf(".")).trim() ||
      "Untitled document",
    content,
  };
}
