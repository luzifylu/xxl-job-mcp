# XXL-JOB MCP

[English](README.md) · [版本矩阵](docs/COMPATIBILITY.md) · [产品需求](docs/PRD.md) · [路线图](docs/ROADMAP.md)

**开发中**。这是非官方社区项目。当前仅提供离线工具 `describe_versions`，查询指定版本的 Admin 接口和执行器 Python 命令。任务管理、用户授权、脚本发布尚未上线。

## 本地运行

使用 Node.js 24 和 pnpm 11.25.0。

```sh
git clone https://github.com/luzifylu/xxl-job-mcp.git
cd xxl-job-mcp
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

将 [示例配置](examples/mcp.json) 中的路径改为实际绝对路径，导入 MCP 客户端。尝试提问“Admin 是 3.5.0，执行器是 2.4.2，Python 任务用什么命令？”预期返回 `python`，机器上的解释器版本仍需确认。

本项目尚未发布 npm 包，请勿安装无作用域的同名包。

参考 [mcp-xxl-job](https://github.com/shaguocgl/mcp-xxl-job) 的产品思路，独立实现。[Apache-2.0](LICENSE)。
