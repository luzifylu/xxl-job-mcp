# XXL-JOB MCP

[简体中文](README.md) · [Compatibility](docs/COMPATIBILITY.md) · [Roadmap](docs/ROADMAP.md)

Compare Python and PowerShell interpreter commands before upgrading an XXL-JOB executor. Look up Admin routes independently of executor versions. Offline mode needs no credentials. For experimental Admin access, run `node dist/demo.js --admin-config` after building. Configure credentials, group IDs and actions in the generated client settings. See [Admin guide](docs/ADMIN.md). Live BEAN runs passed for 2.4.2 and 3.5.0 with matching executors. Groovy, Shell, Python 3, Node.js and PHP scripts ran successfully on both tags. The optional logContent permission enables paged executor output via get_job_log. Keyword redaction can miss sensitive data. Use an isolated test instance. You can patch stopped tasks, copy tasks within a group, inspect GLUE revisions and restore a version as a new save. Generated configurations enable `confirmWrites`, requiring form elicitation on a trusted MCP client. Existing configurations without that option retain standing grants. This project has no npm release yet.

## Run your first comparison

Use Git, Node.js 24 and pnpm 11.25.0.

```sh
git clone https://github.com/luzifylu/xxl-job-mcp.git
cd xxl-job-mcp
pnpm install --frozen-lockfile
pnpm build
pnpm demo
```

The demo starts the stdio server, calls `compare_runtimes`, prints JSON and exits. Expect these changes:

| GLUE | 2.4.2 | 3.5.0 |
| --- | --- | --- |
| GLUE_PYTHON | `python` | `python3` |
| GLUE_PYTHON2 | — | `python` |
| GLUE_POWERSHELL | `powershell` | `pwsh` |

A dash indicates a missing mode. Verify that the executor can find the required commands on its host. The comparison uses upstream source only.

Try `pnpm demo 3.3.2 3.5.0` for a PowerShell-only change. Supported tags are 2.4.2, 3.0.0, 3.3.2 and 3.5.0.

## Connect your client

Run `node dist/demo.js --config`. Merge the generated entry into your client's `mcpServers` object or use its command and argument to create a local stdio server. Reload the client and ask:

> Use describe_versions for Admin 3.5.0 and executor 2.4.2. Which create route and Python command apply?

Expect `/jobinfo/insert` and `python`. If the client cannot find the server, rebuild and regenerate paths. Running the stdio server directly waits for input.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Apache-2.0](LICENSE)
