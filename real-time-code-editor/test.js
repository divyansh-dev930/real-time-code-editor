import test from "node:test";
import assert from "node:assert/strict";
import { transition, diff } from "./public/engine.js";
test("stale edits cannot overwrite", () => {
  const { state } = transition(undefined, { text: "a", rev: 0 });
  assert.equal(transition(state, { text: "b", rev: 0 }).result.conflict, true);
  assert.equal(state.text, "a");
  assert.throws(() => transition(state, { text: "x".repeat(12001), rev: 1 }));
});
test("line comparison excludes shared edges", () =>
  assert.equal(diff("a\nb\nc", "a\nd\nc"), "- b\n+ d"));

import { mergeLines } from "./public/engine.js";
test("combine independent lines and refuse overlapping or shifted edits", () => {
  assert.equal(mergeLines("a\nb", "A\nb", "a\nB"), "A\nB");
  assert.equal(mergeLines("a", "b", "c"), null);
  assert.equal(mergeLines("a", "a\nb", "z"), null);
});
