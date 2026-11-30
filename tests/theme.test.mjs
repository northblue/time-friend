import test from "node:test";
import assert from "node:assert/strict";
import { isThemeId, resolveThemeId, THEME_IDS } from "../src/lib/theme.ts";

test("theme choices accept only supported persisted values", () => {
  assert.deepEqual(THEME_IDS, ["earthy", "ocean", "summer", "dusk", "energy"]);
  for (const theme of THEME_IDS) assert.equal(isThemeId(theme), true);
  for (const value of ["", "dark", "calm", "vivid", "playful", "EARTHY", null, undefined, 1]) {
    assert.equal(isThemeId(value), false);
  }
});

test("legacy theme cookies migrate to the closest new palette", () => {
  assert.equal(resolveThemeId("calm"), "earthy");
  assert.equal(resolveThemeId("vivid"), "ocean");
  assert.equal(resolveThemeId("playful"), "summer");
  assert.equal(resolveThemeId("dusk"), "dusk");
  assert.equal(resolveThemeId("unknown"), null);
});
