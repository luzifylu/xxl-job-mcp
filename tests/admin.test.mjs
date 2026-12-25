import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

for (const version of ["2.4.2", "3.5.0"])
  test(`MCP lifecycle ${version}`, async () => {
    const modern = version === "3.5.0";
    let job,
      logins = 0,
      writes = 0,
      expire = true;
    const errors = [];
    const server = createServer(async (req, res) => {
      try {
        let text = "";
        for await (const piece of req) text += piece;
        const args = Object.fromEntries(new URLSearchParams(text));
        const respond = (obj) => {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(obj));
        };
        const success = (data) =>
          respond(modern ? { code: 200, data } : { code: 200, content: data });
        const page = (rows) => {
          if (modern) success({ data: rows, total: rows.length });
          else respond({ data: rows, recordsFiltered: rows.length });
        };
        if (req.url === (modern ? "/auth/doLogin" : "/login")) {
          assert.equal(args.password, "secret");
          logins++;
          res.setHeader("Set-Cookie", `session=${logins}; HttpOnly; Path=/`);
          return success(null);
        }
        assert.equal(req.headers.cookie, `session=${logins}`);
        if (expire) {
          expire = false;
          res.writeHead(302, { location: "/login" });
          return res.end();
        }
        if (req.url === "/joblog/logDetailCat") {
          assert.equal(args.logId, "3");
          assert.equal(args.fromLineNum, "1");
          return success({
            fromLineNum: 1,
            toLineNum: 3,
            logContent: "first\npassword=secret\nlast\n",
            end: true,
          });
        }
        if (req.url.endsWith("/pageList")) {
          assert.ok(modern ? "pagesize" in args : "length" in args);
          if (req.url === "/jobgroup/pageList")
            return page([{ id: 7 }, { id: 8 }]);
          assert.equal(args.jobGroup, "7");
          if (req.url === "/joblog/pageList")
            return page([
              {
                id: 3,
                jobGroup: 7,
                jobId: 42,
                handleCode: 200,
                handleMsg: "secret",
              },
            ]);
          assert.ok(modern ? "name" in args : "jobDesc" in args);
          return page(job ? [job] : []);
        }
        if (req.url === "/jobinfo/nextTriggerTime")
          return success(["2030-01-01 02:00:00"]);
        writes++;
        if (req.url === (modern ? "/jobinfo/insert" : "/jobinfo/add")) {
          assert.equal(args[modern ? "name" : "jobDesc"], "demo");
          job = { ...args, id: 42, jobGroup: 7, triggerStatus: 0 };
          return success("42");
        }
        if (req.url === "/jobinfo/update") {
          assert.equal(args.executorParam, "secret");
          job.scheduleConf = args.scheduleConf;
          return success(null);
        }
        if (req.url === "/jobinfo/trigger") {
          assert.equal(args.id, "42");
          res.writeHead(302, { location: "/login" });
          return res.end();
        }
        assert.equal(args[modern ? "ids[]" : "id"], "42");
        if (req.url === (modern ? "/jobinfo/delete" : "/jobinfo/remove"))
          job = null;
        else job.triggerStatus = req.url === "/jobinfo/start" ? 1 : 0;
        success(null);
      } catch (e) {
        errors.push(e);
        res.writeHead(500);
        res.end();
      }
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const cfg = {
      version,
      url: `http://127.0.0.1:${server.address().port}`,
      groups: [7],
      usernameEnv: "TEST_USER",
      passwordEnv: "TEST_PASS",
      allow: [
        "logContent",
        "create",
        "script",
        "update",
        "trigger",
        "start",
        "stop",
        "delete",
      ],
    };
    const client = new Client({ name: "integration", version: "1" });
    try {
      await client.connect(
        new StdioClientTransport({
          command: process.execPath,
          args: ["dist/index.js"],
          env: {
            TEST_USER: "admin",
            TEST_PASS: "secret",
            XXL_JOB_ENVIRONMENTS: JSON.stringify({
              test: cfg,
              restricted: { ...cfg, allow: ["create"] },
            }),
          },
        }),
      );
      const call = async (name, args = {}, error = "") => {
        const r = await client.callTool({
          name,
          arguments: { environment: "test", ...args },
        });
        const text = r.content[0].text;
        assert.ok(!text.includes("secret"));
        if (error) {
          assert.equal(r.isError, true);
          assert.ok(text.includes(error), text);
          return;
        }
        assert.ok(!r.isError, text);
        return JSON.parse(text).result;
      };
      assert.equal((await call("list_executors")).items.length, 1);
      assert.equal(logins, 2);
      await call("list_jobs", { jobGroup: 8 }, "GROUP_DENIED");
      const schedule = { scheduleType: "FIX_RATE", scheduleConf: "60" };
      assert.equal((await call("preview_schedule", schedule)).length, 1);
      const draft = {
        jobGroup: 7,
        name: "demo",
        author: "tester",
        glueType: "GLUE_PYTHON",
        glueSource: "print(1)",
        executorParam: "secret",
        ...schedule,
      };
      await call(
        "prepare_create_job",
        { ...draft, environment: "restricted" },
        "DENIED",
      );
      const plan = await call("prepare_create_job", draft);
      const apply = (p, e) =>
        call("apply_operation", { operationId: p.operationId }, e);
      assert.equal(writes, 0);
      await call(
        "apply_operation",
        { operationId: plan.operationId, environment: "restricted" },
        "INVALID_OR_EXPIRED",
      );
      assert.equal((await apply(plan)).status, "CREATED_STOPPED");
      await apply(plan, "INVALID_OR_EXPIRED");
      assert.equal(writes, 1);
      assert.equal(
        (await call("list_jobs", { jobGroup: 7 })).items[0].name,
        "demo",
      );
      assert.equal(
        (await call("list_job_logs", { jobGroup: 7 })).items.length,
        1,
      );
      const args = { jobGroup: 7, jobId: 42, logId: 3, maxLines: 2 };
      await call(
        "get_job_log",
        { ...args, environment: "restricted" },
        "DENIED",
      );
      await call("get_job_log", { ...args, jobGroup: 8 }, "GROUP_DENIED");
      await call("get_job_log", { ...args, jobId: 43 }, "LOG_NOT_FOUND");
      await call("get_job_log", { ...args, logId: 4 }, "LOG_NOT_FOUND");
      const log = await call("get_job_log", args);
      assert.deepEqual(log.lines, ["first", "[REDACTED]"]);
      assert.equal(log.nextLineNum, 3);
      assert.equal(log.end, false);
      const change = (action, extra = {}) =>
        call("prepare_job_change", {
          jobGroup: 7,
          jobId: 42,
          action,
          ...extra,
        });
      const stale = await change("start");
      job.author = "changed";
      await apply(stale, "CONFLICT");
      assert.equal(
        (
          await apply(
            await change("update", {
              schedule: { ...schedule, scheduleConf: "120" },
            }),
          )
        ).status,
        "VERIFIED",
      );
      assert.equal((await apply(await change("start"))).status, "VERIFIED");
      await call(
        "prepare_job_change",
        { jobGroup: 7, jobId: 42, action: "delete" },
        "STOP_FIRST",
      );
      assert.equal((await apply(await change("stop"))).status, "VERIFIED");
      await apply(await change("trigger"), "UNKNOWN_RESULT");
      assert.equal(writes, 5);
      assert.equal((await apply(await change("delete"))).status, "VERIFIED");
      assert.equal(job, null);
    } finally {
      await client.close();
      server.close();
      assert.deepEqual(errors, []);
    }
  });
