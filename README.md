# XXL-JOB MCP

[简体中文](README.zh-CN.md) · [Compatibility](docs/COMPATIBILITY.md) · [Roadmap](docs/ROADMAP.md)

**Work in progress.** An unofficial MCP server for XXL-JOB. The first tool, `describe_versions`, looks up Admin routes and executor Python commands from four upstream tags. It works offline. Live job management, permissions and script publishing are planned.

## Run from source

Use Node.js 24 and pnpm 11.25.0.

```sh
git clone https://github.com/luzifylu/xxl-job-mcp.git
cd xxl-job-mcp
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

Set the absolute path in [the stdio example](examples/mcp.json) and load it in your MCP client. Ask “Which Python command does a 2.4.2 executor use with a 3.5.0 Admin?” Expect `python`. The interpreter version on the machine remains unknown.

No npm package has been published by this project. The unscoped npm package belongs to a separate project.

## Development

[Architecture](docs/ARCHITECTURE.md) · [Product requirements (Chinese)](docs/PRD.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Inspired by [mcp-xxl-job](https://github.com/shaguocgl/mcp-xxl-job). Independent implementation. [Apache-2.0](LICENSE).
