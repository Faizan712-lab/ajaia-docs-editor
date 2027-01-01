import { it, expect } from "vitest";
import { parseFile, clean } from "../lib/import";
import { fileError } from "../lib/model";
it("imports Markdown and derives a title", async () => {
  const doc = await parseFile(
    new File(["# Welcome\n\n- **First**"], "draft.v1.MD"),
  );
  expect(doc.title).toBe("draft.v1");
  expect(doc.content).toContain("<h1>Welcome</h1>");
  expect(doc.content).toContain("<li><strong>First</strong></li>");
});
it("preserves plain text without executing markup", async () => {
  expect((await parseFile(new File(["<b> &\r\nNext"], "a.txt"))).content).toBe(
    "<p>&lt;b&gt; &amp;</p><p>Next</p>",
  );
});
it("removes unsafe elements, handlers and URLs", async () => {
  const { content } = await parseFile(
    new File(
      [
        '<script>alert(1)</script>\n\n<p onclick="attack()">safe<img src=x onerror="attack()"></p>\n\n[link](javascript:alert)',
      ],
      "a.md",
    ),
  );
  expect(content).toContain("safe");
  expect(content).not.toMatch(/script|alert|onclick|onerror|attack|href/i);
  expect(clean('<a href="java&#x73;cript:alert()">a</a>')).toBe("<a>a</a>");
});
it.each(["a.exe", "a.pdf", "a.md.exe"])("rejects %s", async (name) => {
  await expect(parseFile(new File(["bad"], name))).rejects.toThrow(/txt/);
});
it.each(["", "  \n"])("rejects empty files", async (text) => {
  await expect(parseFile(new File([text], "a.md"))).rejects.toThrow(/empty/);
});
it("enforces the byte limit", async () => {
  expect(fileError({ name: "a.txt", size: 2097152 })).toBeUndefined();
  await expect(
    parseFile(new File([new Uint8Array(2097153)], "a.txt")),
  ).rejects.toThrow(/2 MB/);
});
