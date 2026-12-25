import { z } from "zod";
import { type Admin, AdminError, ensure, id } from "./admin.js";

export const logInput = {
  jobGroup: id,
  jobId: id,
  logId: z.int().positive(),
  fromLineNum: id.default(1),
  maxLines: id.max(500).default(100),
};
const payload = z.object({
  fromLineNum: z.int().positive(),
  toLineNum: z.int().nonnegative(),
  logContent: z.string().nullish(),
  end: z.boolean(),
});
const secret =
  /\b(?:password|passwd|secret|token|authorization|api[_-]?key|cookie|access[_-]?token|private[_-]?key|bearer)\b|(?:password|token|secret)\s*[:=]/i;
export function logChunk(raw: unknown, from: number, limit: number) {
  const data = payload.parse(raw);
  ensure(data.fromLineNum === from, "INVALID_LOG_OFFSET");
  const lines: string[] = [];
  let size = 0;

  const body = data.logContent ?? "";
  let pos = 0;
  while (pos < body.length && lines.length < limit) {
    const eol = body.indexOf("\n", pos);
    const line = body
      .slice(pos, eol < 0 ? body.length : eol)
      .replace(/\r$/, "");
    let clean = secret.test(line) ? "[REDACTED]" : line;
    if (Buffer.byteLength(clean) > 65535)
      clean = "[LINE OMITTED: exceeds 64 KiB]";
    const bytes = Buffer.byteLength(clean) + 1;
    if (size + bytes > 65536) break;
    lines.push(clean);
    size += bytes;
    pos = eol < 0 ? body.length : eol + 1;
  }
  const truncated = pos < body.length;
  const nextLineNum = truncated
    ? from + lines.length
    : Math.max(from, data.toLineNum + 1);
  return {
    fromLineNum: from,
    nextLineNum,
    lines,
    truncated,
    end: !truncated && data.end,
  };
}
export async function getJobLog(
  db: Admin,
  a: z.infer<z.ZodObject<typeof logInput>>,
) {
  db.group(a.jobGroup);
  db.permit("logContent");
  // The legacy endpoint takes only logId. Verify ownership before calling it.
  const { jobGroup, jobId, logId, fromLineNum } = a;
  for (let page = 1; page <= 50; page++) {
    const { rows, more } = await db.page(
      "joblog",
      { jobGroup, jobId, logStatus: -1, filterTime: "" },
      page,
      100,
    );
    if (
      rows.some(
        (r) => r.id === logId && r.jobId === jobId && r.jobGroup === jobGroup,
      )
    ) {
      const result = await db.request("/joblog/logDetailCat", {
        logId,
        fromLineNum,
      });
      return {
        jobGroup,
        jobId,
        logId,
        ...logChunk(
          db.modern ? result.data : result.content,
          fromLineNum,
          a.maxLines,
        ),
      };
    }
    ensure(more, "LOG_NOT_FOUND");
  }
  throw new AdminError("SEARCH_INCOMPLETE");
}
