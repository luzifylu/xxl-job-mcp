import { z } from "zod";
import { describeVersions } from "./profiles.js";

export const id = z.number().int().positive().max(2147483647);
const action = z.enum([
  "create",
  "script",
  "logContent",
  "scriptRead",
  "copy",
  "configRead",
  "update",
  "start",
  "stop",
  "trigger",
  "delete",
]);
export const config = z.strictObject({
  url: z.url().refine((s) => {
    const u = new URL(s);
    return (
      ["https:", "http:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
    );
  }),
  version: z.enum(["2.4.2", "3.5.0"]),
  usernameEnv: z.string().min(1),
  passwordEnv: z.string().min(1),
  groups: z.array(id).nonempty(),
  allow: z.array(action).default([]),
  confirmWrites: z.boolean().default(false),
  executorVersion: z.enum(["2.4.2", "3.0.0", "3.3.2", "3.5.0"]).optional(),
});
type Config = z.infer<typeof config>;
export type Form = Record<string, string | number>;
const row = z.object({ id: z.number().int().positive() }).catchall(z.unknown());
export type Row = z.infer<typeof row>;
export class AdminError extends Error {}
export function ensure(ok: unknown, message: string): asserts ok {
  if (!ok) throw new AdminError(message);
}
export class Admin {
  private cookie = "";
  private pending?: Promise<void>;
  readonly modern: boolean;
  readonly profile;
  constructor(
    readonly settings: Config,
    private username: string,
    private password: string,
  ) {
    this.modern = settings.version === "3.5.0";
    this.profile = describeVersions(settings.version, settings.executorVersion);
  }
  group(group: number) {
    ensure(this.settings.groups.includes(group), "GROUP_DENIED");
  }
  permit(permission: z.infer<typeof action>) {
    ensure(this.settings.allow.includes(permission), `DENIED: ${permission}`);
  }
  private async post(path: string, fields: Form, cookie: string) {
    const body = new URLSearchParams();
    for (const [key, value] of Object.entries(fields))
      body.set(key, String(value));
    return fetch(this.settings.url.replace(/\/+$/, "") + path, {
      method: "POST",
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      headers: {
        accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
        ...(cookie ? { cookie } : {}),
      },
    });
  }
  private async login() {
    const res = await this.post(
      this.profile.login,
      { userName: this.username, password: this.password },
      "",
    );
    ensure(res.ok && (await res.json()).code === 200, "AUTH_FAILED");
    const cookies = res.headers
      .getSetCookie()
      .map((s) => s.split(";")[0])
      .filter(Boolean);
    ensure(cookies.length, "LOGIN_COOKIE_MISSING");
    this.cookie = cookies.join("; ");
  }
  async editor(jobId: number) {
    // Called only after a scoped job lookup has established the session.
    ensure(this.cookie, "AUTH_EXPIRED");
    const response = await this.post("/jobcode", { jobId }, this.cookie);
    ensure(
      response.ok &&
        response.headers.get("content-type")?.includes("text/html"),
      "UNSUPPORTED_HISTORY_PAGE",
    );
    return response.text();
  }
  async request(path: string, form: Form, write = false) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!this.cookie) {
        this.pending ??= this.login().finally(() => {
          this.pending = undefined;
        });
        await this.pending;
      }
      const used = this.cookie;
      try {
        const res = await this.post(path, form, used);
        if (
          res.status === 401 ||
          [301, 302, 303, 307, 308].includes(res.status) ||
          res.headers.get("content-type")?.includes("text/html")
        ) {
          await res.body?.cancel();
          if (this.cookie === used) this.cookie = "";
          if (write)
            throw new AdminError(
              "UNKNOWN_RESULT: verify in Admin before retrying",
            );
          continue;
        }
        ensure(res.ok, write ? "UNKNOWN_RESULT" : `HTTP_${res.status}`);
        const result = await res.json();
        if (result.code !== undefined)
          ensure(result.code === 200, "ADMIN_REJECTED");
        if (!path.endsWith("/pageList") || this.modern)
          ensure(
            result.code === 200,
            write ? "UNKNOWN_RESULT" : "UNEXPECTED_RESPONSE",
          );
        return result;
      } catch (e) {
        if (e instanceof AdminError) throw e;
        throw new AdminError(
          write
            ? "UNKNOWN_RESULT: verify in Admin before retrying"
            : "ADMIN_REQUEST_FAILED",
        );
      }
    }
    throw new AdminError("AUTH_EXPIRED");
  }
  async page(
    resource: "jobinfo" | "jobgroup" | "joblog",
    fields: Form,
    page: number,
    size: number,
  ) {
    const offset = (page - 1) * size;
    const raw = await this.request(`/${resource}/pageList`, {
      ...fields,
      ...(this.modern
        ? { offset, pagesize: size }
        : { start: offset, length: size }),
    });
    const data = this.modern ? raw.data : raw;
    const rows = z.array(row).parse(data.data);
    const total = z
      .number()
      .int()
      .nonnegative()
      .parse(
        this.modern ? data.total : (data.recordsFiltered ?? data.recordsTotal),
      );
    return { rows, total, more: offset + rows.length < total };
  }
  jobs(group: number, page: number, size: number, name = "") {
    this.group(group);
    return this.page(
      "jobinfo",
      {
        jobGroup: group,
        triggerStatus: -1,
        executorHandler: "",
        author: "",
        [this.modern ? "name" : "jobDesc"]: name,
      },
      page,
      size,
    );
  }
  async find(group: number, jobId: number) {
    for (let page = 1; page <= 50; page++) {
      const { rows, more } = await this.jobs(group, page, 100);
      const found = rows.find((r) => r.id === jobId && r.jobGroup === group);
      if (found) return found;
      if (!more) return null;
    }
    throw new AdminError("SEARCH_INCOMPLETE");
  }
}

export function environments(env: NodeJS.ProcessEnv) {
  const result = new Map<string, Admin>();
  if (env.XXL_JOB_ENVIRONMENTS === undefined) return result;
  const settings = z
    .record(z.string().regex(/^[a-zA-Z0-9_-]+$/), config)
    .parse(JSON.parse(env.XXL_JOB_ENVIRONMENTS));
  for (const [name, c] of Object.entries(settings)) {
    const user = env[c.usernameEnv],
      pass = env[c.passwordEnv];
    ensure(user && pass, "MISSING_CREDENTIALS");
    result.set(name, new Admin(c, user, pass));
  }
  return result;
}
