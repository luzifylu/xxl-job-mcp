<div align="center">
<img src="assets/logo.svg" width="88" alt="XXL-JOB MCP">
<h1>XXL-JOB MCP</h1>
<p>在 AI 客户端里管理定时任务、排查执行失败、恢复 GLUE 脚本。</p>

[![CI](https://github.com/luzifylu/xxl-job-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/luzifylu/xxl-job-mcp/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/luzifylu/xxl-job-mcp)](https://github.com/luzifylu/xxl-job-mcp/releases/latest)
[![License](https://img.shields.io/badge/license-Apache--2.0-147d74)](LICENSE)

[English](README.en.md) · [下载安装包](https://github.com/luzifylu/xxl-job-mcp/releases/tag/v0.1.0) · [接入调度中心](docs/ADMIN.md) · [兼容矩阵](docs/COMPATIBILITY.md)
</div>

> 帮我在测试环境创建一个 Python 任务，保持停止。手动跑一次，检查输出里有没有 Report ready。

![创建 Python 任务、触发并读取执行日志](assets/demo.gif)

上图根据 XXL-JOB 3.5.0 的真实 MCP 调用结果重绘。任务 24 的调度和执行结果均为 200，工具从日志 8 读到了预期输出。测试任务已删除。

## 第一次使用

准备 Node.js 24。任选一种方式启动，离线试用无需账号。这个非官方项目尚未在 npm 公共仓库发布，请勿安装同名包。

**支持 MCPB 的客户端**：下载 [xxl-job-mcp-0.1.0.mcpb](https://github.com/luzifylu/xxl-job-mcp/releases/download/v0.1.0/xxl-job-mcp-0.1.0.mcpb)，用客户端导入。离线试用时保留环境配置 `{}`。

**终端或其他 stdio 客户端**：在空目录执行以下命令。安装包来自本项目的 GitHub Release，依赖由 npm 安装。

```sh
npm install https://github.com/luzifylu/xxl-job-mcp/releases/download/v0.1.0/luzifylu-xxl-job-mcp-0.1.0.tgz
node node_modules/@luzifylu/xxl-job-mcp/dist/demo.js 3.3.2 3.5.0
```

预期看到 PowerShell 的命令从 `powershell` 变为 `pwsh`。接下来生成客户端配置：

```sh
node node_modules/@luzifylu/xxl-job-mcp/dist/demo.js --admin-config
```

将输出中的示例值换成本机配置，合并到客户端的 `mcpServers`。如果只想查询版本，把最后一个参数换成 `--config`。

## 连接 XXL-JOB Admin

按[接入指南](docs/ADMIN.md)配置 URL、准确版本、执行器组、账号和允许的操作。MCPB 用户将环境对象填入 **Environment JSON**，凭证填入单独的用户名和密码框，环境变量名沿用示例中的 `XXL_TEST_USER` 和 `XXL_TEST_PASSWORD`。

| 你可以这样问 | 用到的工具 |
| --- | --- |
| 测试环境的 7 号组有哪些任务？ | `list_jobs`、`get_job` |
| 这个 Cron 接下来五次什么时候执行？ | `preview_schedule` |
| 复制任务 42，新任务保持停止。 | `prepare_copy_job` |
| 找出最近失败的一次执行，读取最后几行日志。 | `list_job_logs`、`get_job_log` |
| 查看脚本历史，预览恢复指定版本。 | `list_script_versions`、`prepare_script_change` |

写入需要先预览，再通过 `apply_operation` 提交。新生成的配置会要求客户端显示确认表单。请先在隔离环境使用，按需授予写入、源码与日志权限。日志关键词过滤可能遗漏敏感信息。

## 实测范围

XXL-JOB 2.4.2 和 3.5.0 搭配同版本执行器，已验证 BEAN、Groovy、Shell、Python 3、Node.js 和 PHP 的执行。PowerShell 和独立 Python 2 模式只验证配置保存。其他版本请参阅[兼容矩阵](docs/COMPATIBILITY.md)。

## 从源码开发

```sh
git clone https://github.com/luzifylu/xxl-job-mcp.git
cd xxl-job-mcp
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm demo
```

使用 pnpm 11.25.0。运行 `pnpm start` 后服务会等待客户端的标准输入。要查看示例输出，请使用 `pnpm demo`。

[路线图](docs/ROADMAP.md) · [架构](docs/ARCHITECTURE.md) · [贡献指南](CONTRIBUTING.md) · [安全反馈](SECURITY.md)

参考 [mcp-xxl-job](https://github.com/shaguocgl/mcp-xxl-job) 的产品思路，独立实现。采用 [Apache-2.0](LICENSE)。
