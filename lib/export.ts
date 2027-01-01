import TurndownService from "turndown";

export function markdownFile(title: string, html: string) {
  const converter = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    emDelimiter: "*",
    codeBlockStyle: "fenced",
  });
  // Preserve underline as inline HTML since Markdown has no native underline.
  converter.addRule("underline", {
    filter: "u",
    replacement: (content) => "<u>" + content + "</u>",
  });
  converter.addRule("strike", {
    filter: ["s", "del"],
    replacement: (content) => "~~" + content + "~~",
  });
  const base = title
    .replace(/[<>:"/\\|?*\p{Cc}]/gu, "-")
    .trim()
    .replace(/\.md$/i, "")
    .replace(/[. ]+$/, "");
  return {
    filename: (base.slice(0, 120) || "Untitled document") + ".md",
    markdown: converter.turndown(html),
  };
}
