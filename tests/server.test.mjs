import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { describeVersions } from "../dist/profiles.js";

test("routes follow exact Admin tags", () => {
  for (const tag of ["2.4.2", "3.0.0"])
    assert.equal(describeVersions(tag).create, "/jobinfo/add");
  for (const tag of ["3.3.2", "3.5.0"])
    assert.equal(describeVersions(tag).create, "/jobinfo/insert");
});
test("executor version is independent", () => {
  assert.equal(describeVersions("3.5.0", "2.4.2").pythonCommand, "python");
  assert.equal(describeVersions("3.5.0").pythonCommand, null);
});
test("stdio discovery, invocation and invalid tag", async () => {
  const client = new Client({ name: "smoke", version: "1" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["dist/index.js"],
      }),
    );
    const { tools } = await client.listTools();
    assert.equal(tools[0].name, "describe_versions");
    const call = (adminVersion) =>
      client.callTool({
        name: "describe_versions",
        arguments: { adminVersion },
      });
    assert.equal(
      (await call("3.3.2")).structuredContent.login,
      "/auth/doLogin",
    );
    assert.equal((await call("9.9.9")).isError, true);
  } finally {
    await client.close();
  }
});
