import { createHash } from "node:crypto";
import { type DefaultTreeAdapterMap, parse } from "parse5";
import { type Admin, ensure, type Row } from "./admin.js";

export function digest(source: string) {
  return createHash("sha256").update(source).digest("hex");
}
export function scriptOf(job: Row) {
  ensure(
    typeof job.glueType === "string" &&
      /^GLUE_(GROOVY|SHELL|PYTHON2?|NODEJS|PHP|POWERSHELL)$/.test(job.glueType),
    "UNSUPPORTED_MODE",
  );
  ensure(typeof job.glueSource === "string", "INCOMPLETE_SCRIPT");
  return job.glueSource;
}
export function parseHistory(html: string, current: string) {
  const root = parse(html, { sourceCodeLocationInfo: true });
  const versions = new Map<string, string>();
  const links = new Set<string>();
  const invalid = "UNSUPPORTED_HISTORY_PAGE";
  function visit(node: DefaultTreeAdapterMap["node"]) {
    if ("tagName" in node) {
      const attr = (name: string) =>
        node.attrs.find((a) => a.name === name)?.value;
      if (
        node.tagName === "a" &&
        attr("class")?.split(/\s+/).includes("source_version")
      ) {
        const key = attr("version");
        ensure(key && !links.has(key), invalid);
        links.add(key);
      }
      if (node.tagName === "textarea") {
        const key = attr("id");
        if (key?.startsWith("version_")) {
          const loc = node.sourceCodeLocation;
          ensure(
            /^version_(now|[1-9]\d*)$/.test(key) &&
              loc?.startTag &&
              loc.endTag &&
              !versions.has(key),
            invalid,
          );
          // These two upstream templates insert raw source. Preserve CRLF and literal entities.
          versions.set(
            key,
            html.slice(loc.startTag.endOffset, loc.endTag.startOffset),
          );
        }
      }
    }
    if ("childNodes" in node) for (const child of node.childNodes) visit(child);
  }
  visit(root);
  ensure(
    versions.get("version_now") === current &&
      versions.size === links.size &&
      versions.size <= 31 &&
      Array.from(links).every((k) => versions.has(k)),
    invalid,
  );
  ensure(
    (html.match(/<\/textarea\s*>/gi) ?? []).length ===
      html.match(/<textarea\b/gi)?.length,
    invalid,
  );
  versions.delete("version_now");
  return Array.from(versions, ([key, source]) => ({
    versionId: key.slice(8),
    source,
    sha256: digest(source),
    length: source.length,
  }));
}
export async function history(db: Admin, job: Row) {
  db.permit("scriptRead");
  const current = scriptOf(job);
  const page = await db.editor(job.id);
  return parseHistory(page, current);
}
