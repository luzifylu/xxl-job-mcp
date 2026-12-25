<div align="center">
<img src="assets/logo.svg" width="88" alt="XXL-JOB MCP">
<h1>XXL-JOB MCP</h1>
<p>Manage jobs, inspect execution logs and restore GLUE scripts from an MCP client.</p>

[简体中文](README.md) · [Download v0.1.0](https://github.com/luzifylu/xxl-job-mcp/releases/tag/v0.1.0) · [Compatibility](docs/COMPATIBILITY.md)
</div>

![Python task lifecycle](assets/demo.gif)

Replay of real MCP responses from XXL-JOB 3.5.0. We created a stopped Python task, triggered it once, checked both return codes and read the expected output from log 8.

## Install

Use Node.js 24. Import the MCPB asset from the release in a compatible client, or install the tarball in an empty directory:

```sh
npm install https://github.com/luzifylu/xxl-job-mcp/releases/download/v0.1.0/luzifylu-xxl-job-mcp-0.1.0.tgz
node node_modules/@luzifylu/xxl-job-mcp/dist/demo.js
node node_modules/@luzifylu/xxl-job-mcp/dist/demo.js --admin-config
```

The offline demo needs no credentials. The last command prints a local client configuration. Replace placeholders before use. For MCPB, use the environment object from the [Admin guide](docs/ADMIN.md) and the separate credential fields. Start with an isolated Admin instance. Grant only the necessary actions and use a trusted client that supports form elicitation.

## Build from source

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
