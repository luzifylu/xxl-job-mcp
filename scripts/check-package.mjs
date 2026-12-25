import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const npm = process.env.npm_execpath;
assert.ok(npm?.endsWith("npm-cli.js"), "Run npm run test:package");
const dir = mkdtempSync(join(tmpdir(), "xxl-job-package-"));
const client = new Client({ name: "package-check", version: "1" });
try {
  const pack = execFileSync(
    process.execPath,
    [npm, "pack", "--silent", "--pack-destination", dir],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .at(-1);
  assert.match(pack, /^[\w.-]+\.tgz$/);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ private: true }));
  execFileSync(
    process.execPath,
    [
      npm,
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--prefer-offline",
      join(dir, pack),
    ],
    { cwd: dir, stdio: "inherit" },
  );
  const bin = join(
    dir,
    "node_modules",
    "@luzifylu",
    "xxl-job-mcp",
    "dist",
    "index.js",
  );
  await client.connect(
    new StdioClientTransport({
      cwd: dir,
      command: process.execPath,
      args: [bin],
    }),
  );
  const result = await client.callTool({
    name: "compare_runtimes",
    arguments: { from: "3.3.2", to: "3.5.0" },
  });
  assert.equal(result.structuredContent.changes[0].mode, "GLUE_POWERSHELL");
  console.log("Installed tarball passed MCP invocation.");
} finally {
  await client.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
