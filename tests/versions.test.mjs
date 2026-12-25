import assert from "node:assert/strict";
import test from "node:test";
import { parseHistory } from "../dist/versions.js";

const markup = (id, source) =>
  `<a class="source_version" version="version_${id}"></a><textarea id="version_${id}">${source}</textarea>`;
const active = markup("now", "current");
test("history preserves literal entities and CRLF without evaluating markup", () => {
  const source = 'print("a < b &amp; c")\r\n';
  const result = parseHistory(active + markup(12, source), "current");
  assert.equal(result[0].versionId, "12");
  assert.equal(result[0].source, source);
  assert.equal(result.length, 1);
});
test("reject ambiguous history, stale editor pages and missing versions", () => {
  for (const page of [
    active + active,
    markup("now", "stale"),
    "<html>login</html>",
    active + markup(1, "broken</textarea>"),
    active + markup(1, "first") + markup(1, "second"),
  ]) {
    assert.throws(
      () => parseHistory(page, "current"),
      /UNSUPPORTED_HISTORY_PAGE/,
    );
  }
});
