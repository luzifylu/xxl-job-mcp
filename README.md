# XXL-JOB MCP

[English](README.en.md) · [版本依据](docs/COMPATIBILITY.md) · [开发进度](https://github.com/luzifylu/xxl-job-mcp/milestone/1)

**用 MCP 查询 XXL-JOB 任务、预览调度，按授权创建或管理任务。** 支持分别配置多个测试环境和执行器组。

> 当前为开发预览版。在 2.4.2 和 3.5.0 的同版本执行器上，已实测 BEAN、Groovy、Shell、Python 3、Node.js 和 PHP 任务。[查看实测范围](docs/COMPATIBILITY.md)。尚未发布 npm 包。请先在隔离测试环境使用。

## 接入调度中心

完成下方安装后，运行 `node dist/demo.js --admin-config`，按[接入指南](docs/ADMIN.md)配置地址、账号、组 ID 和动作权限。重载客户端后可以这样问：

> 在 test 环境查一下 7 号执行器组有哪些任务，列出最近的执行结果。若已授权 logContent，读取指定任务的执行日志并分析。

> 帮我预览一个每天凌晨 2 点执行的 dailyReport 任务，先不要提交。

> 复制 test 环境中 7 号组的任务 42，新任务叫“日报验证”，保持停止。列出复制时清空的字段。

> 列出这个 Python 任务的历史版本。读取我指定的版本，预览恢复操作，暂不提交。

写操作分为预览和执行。新生成的配置启用 `confirmWrites`，执行前需要客户端显示 MCP 确认表单。请使用支持该功能的可信客户端。旧配置未设置此项时，原有持续授权保持生效。

## 无账号试用

例如，从 2.4.2 升到 3.5.0，同一个 Python 任务会改用哪个命令？运行下面的示例就能看到这三处变化。

| GLUE | 2.4.2 | 3.5.0 |
| --- | --- | --- |
| GLUE_PYTHON | `python` | `python3` |
| GLUE_PYTHON2 | — | `python` |
| GLUE_POWERSHELL | `powershell` | `pwsh` |

如果机器上只装了 `powershell`，升级前需要确认执行器进程能否找到 `pwsh`。表中的命令来自上游源码，工具不会检查你的机器。破折号表示该版本没有这个独立模式。



## 第一次使用

### 1. 在终端试跑

准备 Git、Node.js 24 和 pnpm 11.25.0。只有 Node.js 时，可先用 `npm install -g pnpm@11.25.0` 安装 pnpm。

```sh
git clone https://github.com/luzifylu/xxl-job-mcp.git
cd xxl-job-mcp
pnpm install --frozen-lockfile
pnpm build
pnpm demo
```

演示会自动启动 MCP 服务、调用工具、打印 JSON 后退出。看到 `changes` 中列出上表三项就表示成功。无需先配置 AI 客户端。

想换版本？在项目目录运行 `pnpm demo 3.3.2 3.5.0`。这次只有 PowerShell 的命令变化。可选版本为 `2.4.2`、`3.0.0`、`3.3.2`、`3.5.0`。

### 2. 仅接入离线工具

在项目目录运行：

```sh
node dist/demo.js --config
```

它会生成含本机绝对路径的 JSON，**不会修改客户端设置**。

- 支持 `mcpServers` 的客户端：把生成的 `xxl-job` 条目合并到已有的 `mcpServers` 中，保留其他服务。[查看配置格式](examples/mcp.json)
- 使用图形界面的客户端：添加本地 stdio 服务，名称填 `xxl-job`，命令填生成的 `command`，参数填 `args` 中的入口文件路径。无需环境变量。

保存并重新加载客户端。工具列表应出现 `compare_runtimes` 和 `describe_versions`。

### 3. 试着问

> 调用 compare_runtimes，比较执行器从 3.3.2 升到 3.5.0 后，哪些 GLUE 脚本需要检查？

> 调用 describe_versions，Admin 是 3.5.0，执行器还是 2.4.2。新增任务走哪个接口？Python 任务使用什么命令？

第二个问题应返回 `/jobinfo/insert` 和 `python`。Admin 与执行器版本分别填写，不能据此推断目标机器的 Python 版本。

## 常见问题

| 现象 | 处理方式 |
| --- | --- |
| 找不到 dist/demo.js | 在项目根目录执行 `pnpm build` |
| 启动服务后没有提示 | stdio 服务等待客户端请求。想直接看结果，用 `pnpm demo` |
| 客户端找不到工具 | 确认本机示例能跑通。移动项目或切换 Node.js 后重新生成配置并重载客户端 |
| 没有我的版本 | [提交版本需求](https://github.com/luzifylu/xxl-job-mcp/issues/new?template=compatibility.md)，写明 Admin 和执行器版本，请勿附带账号或真实日志 |

## 项目与贡献

[路线图](docs/ROADMAP.md) · [需求文档](docs/PRD.md) · [架构](docs/ARCHITECTURE.md) · [贡献指南](CONTRIBUTING.md) · [安全反馈](SECURITY.md)

参考 [mcp-xxl-job](https://github.com/shaguocgl/mcp-xxl-job) 的产品思路，独立实现。采用 [Apache-2.0](LICENSE)。
