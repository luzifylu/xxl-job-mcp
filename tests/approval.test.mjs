import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ElicitRequestSchema } from "@modelcontextprotocol/sdk/types.js";

for (const answer of ["unsupported", "decline", "unchecked", "approve"])
  test(`confirmWrites ${answer}`, async () => {
    let writes = 0,
      prompts = 0;
    const api = createServer((req, res) => {
      res.setHeader("content-type", "application/json");
      if (req.url === "/login") {
        res.setHeader("set-cookie", "sid=lab");
        return res.end('{"code":200}');
      }
      if (req.url === "/jobinfo/add") {
        writes++;
        return res.end('{"code":200,"content":"8"}');
      }
      res.end('{"data":[],"recordsTotal":0}');
    });
    api.listen(0, "127.0.0.1");
    await once(api, "listening");
    const client = new Client(
      { name: "consent", version: "1" },
      {
        capabilities:
          answer === "unsupported" ? {} : { elicitation: { form: {} } },
      },
    );
    if (answer !== "unsupported")
      client.setRequestHandler(ElicitRequestSchema, async (request) => {
        prompts++;
        assert.match(request.params.message, /demo/);
        assert.ok(!request.params.message.includes("private-param"));
        if (answer === "decline") return { action: "decline" };
        return { action: "accept", content: { approve: answer === "approve" } };
      });
    try {
      const test = {
        url: `http://127.0.0.1:${api.address().port}`,
        version: "2.4.2",
        groups: [1],
        usernameEnv: "U",
        passwordEnv: "P",
        allow: ["create"],
        confirmWrites: true,
      };
      await client.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: ["dist/index.js"],
          env: {
            U: "lab",
            P: "fixture",
            XXL_JOB_ENVIRONMENTS: JSON.stringify({ test }),
          },
        }),
      );
      const call = (name, args) =>
        client.callTool({ name, arguments: { environment: "test", ...args } });
      const preview = await call("prepare_create_job", {
        jobGroup: 1,
        name: "demo",
        author: "test",
        glueType: "BEAN",
        executorHandler: "handler",
        scheduleType: "NONE",
        executorParam: "private-param",
      });
      const { operationId } = JSON.parse(preview.content[0].text).result;
      const r = await call("apply_operation", { operationId });
      if (answer === "approve") assert.ok(!r.isError, r.content[0].text);
      else assert.match(r.content[0].text, /APPROVAL_REQUIRED_OR_DECLINED/);
      assert.equal(
        (await call("apply_operation", { operationId })).isError,
        true,
      );
      assert.equal(prompts, answer === "unsupported" ? 0 : 1);
      assert.equal(writes, answer === "approve" ? 1 : 0);
    } finally {
      await client.close();
      api.close();
    }
  });
