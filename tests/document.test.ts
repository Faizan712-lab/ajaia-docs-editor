import { expect, it } from "vitest";
import { previewText } from "../lib/preview";
import { markdownFile } from "../lib/export";

it("extracts two plain lines, decoding entities and preserving inline spacing", () => {
  expect(
    previewText(
      "<h2>Q1 &amp; Q2</h2><p>Write <strong>this</strong> up<br>Third</p>",
    ),
  ).toBe("Q1 & Q2\nWrite this up");
  expect(previewText("<p>&nbsp;<br></p><script>ignored</script>")).toBe("");
});
it("converts rich text into a Markdown download with a safe name", () => {
  const file = markdownFile(
    "Road/map.md",
    "<h1>Plan</h1><p><strong>Ship</strong> <em>soon</em></p><ul><li>Review</li></ul>",
  );
  expect(file.filename).toBe("Road-map.md");
  expect(file.markdown).toMatch(
    /^# Plan\n\n\*\*Ship\*\* \*soon\*\n\n- +Review$/,
  );
  expect(markdownFile(" ", "<p></p>")).toEqual({
    filename: "Untitled document.md",
    markdown: "",
  });
});
