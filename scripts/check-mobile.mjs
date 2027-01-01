// Uses an isolated temporary document on the local server and installed Chrome.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = "http://127.0.0.1:" + (process.env.PORT || 3143);
const browser = await chromium.launch({ channel: "chrome", headless: true });
const headers = { "x-user-id": "user-alice" };
const name = "Mobile check " + Date.now();
const form = new FormData();
form.append(
  "file",
  new File(["# " + name + "\n\n**Test** preview\n\nThird line"], name + ".md"),
);
let id;
try {
  const response = await fetch(root + "/api/docs", {
    method: "POST",
    headers,
    body: form,
  });
  assert.equal(response.status, 201);
  id = (await response.json()).id;
  for (const [user_id, role] of [
    ["user-bob", "editor"],
    ["user-maya", "viewer"],
  ]) {
    const share = await fetch(root + "/api/docs/" + id + "/shares", {
      method: "POST",
      headers,
      body: JSON.stringify({ user_id, role }),
    });
    assert.ok(share.ok);
  }
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(15000);
  async function check(label) {
    const metrics = await page.evaluate(() => {
      const controls = [
        ...document.querySelectorAll(
          "header a,header input,header summary,header .btn, .heading .btn, .actions summary,.actions .btn",
        ),
      ];
      return {
        width: document.documentElement.scrollWidth,
        offscreen: controls
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.left < 0 ||
              r.right > 375 ||
              !r.width ||
              !r.height ||
              !el.contains(
                document.elementFromPoint(
                  r.x + r.width / 2,
                  r.y + r.height / 2,
                ),
              )
            );
          })
          .map((el) => el.outerHTML.slice(0, 70)),
      };
    });
    console.log(label, metrics);
    assert.equal(metrics.width, 375);
    assert.deepEqual(metrics.offscreen, []);
  }
  await page.goto(root);
  const launch = page.getByRole("link", { name });
  await launch.waitFor();
  await check("Dashboard");
  const preview = page
    .locator("article")
    .filter({ has: launch })
    .locator(".preview");
  assert.ok(
    await preview.evaluate(
      (el) =>
        el.clientHeight <=
          2 * parseFloat(getComputedStyle(el).lineHeight) + 1 &&
        el.innerText.includes("Test preview") &&
        !el.innerText.includes("Third"),
    ),
  );
  const url = await launch.getAttribute("href");
  await launch.click();
  for (const [role, account, path] of [
    ["owner", "user-alice", url],
    ["editor", "user-bob", url],
    ["viewer", "user-maya", url],
  ]) {
    if (role !== "owner") {
      await page.evaluate(
        (id) => localStorage.setItem("ajaia-user", id),
        account,
      );
      await page.goto(root + path);
    }
    await page.locator(".tiptap").waitFor();
    await check(role);
    if (role !== "viewer") {
      const toolbar = page.locator(".toolbar > div");
      const widths = await toolbar.evaluate((el) => [
        el.clientWidth,
        el.scrollWidth,
      ]);
      console.log("Toolbar viewport/content", widths);
      assert.ok(widths[0] <= 375);
      await page.getByTitle("Numbered list").click({ trial: true });
      await check(role + " after toolbar scroll");
    } else {
      await page.locator(".view").waitFor();
      assert.equal(await page.locator(".toolbar").count(), 0);
    }
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export as .md" }).click(),
    ]);
    const name = await page.locator(".docTitle").inputValue();
    assert.equal(download.suggestedFilename(), name + ".md");
    const markdown = await readFile(await download.path(), "utf8");
    assert.ok(markdown.startsWith("# " + name));
    console.log(role, download.suggestedFilename(), markdown.length);
  }
} finally {
  await browser.close();
  if (id) {
    const deleted = await fetch(root + "/api/docs/" + id, {
      headers,
      method: "DELETE",
    });
    assert.ok(deleted.ok);
    console.log("Temporary document removed");
  }
}
