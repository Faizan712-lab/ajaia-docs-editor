import { it, expect } from "vitest";
import { allowed } from "../lib/model";
it.each([
  ["owner", true, true, true, true],
  ["editor", true, true, false, false],
  ["viewer", true, false, false, false],
  [null, false, false, false, false],
  ["unknown", false, false, false, false],
])("permissions for %s", (role, read, edit, share, del) => {
  expect(allowed(role, "read")).toBe(read);
  expect(allowed(role, "edit")).toBe(edit);
  expect(allowed(role, "share")).toBe(share);
  expect(allowed(role, "delete")).toBe(del);
});
