import assert from "node:assert/strict";
import test from "node:test";
import { logChunk } from "../dist/logs.js";

test("empty final read preserves cursor", () => {
  const r = logChunk(
    { fromLineNum: 7, toLineNum: 6, end: true, logContent: "" },
    7,
    10,
  );
  assert.equal(r.nextLineNum, 7);
  assert.equal(r.end, true);
});
test("bound large output and advance past an oversized line", () => {
  const data = {
    fromLineNum: 1,
    toLineNum: 3,
    end: true,
    logContent: `${"x".repeat(66000)}\n${"字".repeat(20000)}\n${"a".repeat(6000)}`,
  };
  const r = logChunk(data, 1, 10);
  assert.equal(r.lines.length, 2);
  assert.ok(r.lines[0].includes("OMITTED"));
  assert.equal(r.nextLineNum, 3);
  assert.equal(r.end, false);
});
