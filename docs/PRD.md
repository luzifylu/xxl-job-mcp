# XXL-JOB MCP 产品需求文档

| 属性 | 内容 |
|---|---|
| 文档版本 | v0.2 · 评审稿 |
| 项目名 | xxl-job-mcp（npm 暂定 @luzifylu/xxl-job-mcp） |
| 目标版本 | v0.1 本地预览版 → v1.0 稳定版 |
| 目标用户 | 使用 XXL-JOB 的开发、测试、运维人员及平台管理员 |
| 项目身份 | 非官方社区开源项目 |
| 产品目标 | 用户通过 MCP 客户端，在授权范围内创建、维护、执行和诊断不同运行模式的 XXL-JOB 任务 |

本文描述拟开发的产品。下文的默认值、接口名和版本范围是建议方案，尚未经过真实环境验证。P0 为首个公开预览版的发布条件，P1 为稳定版目标，P2 为后续选项。

## 1. 产品决策

1. 首版支持读写。用户按环境和执行器组授权。首次配置明确选择范围，之后按规则自动执行或逐次确认。
2. 以 XXL-JOB 的运行模式设计任务接口。用户可以从 Handler 名称、现有脚本、自然语言或已有任务开始，无需 Java 项目。
3. 创建、部署脚本、启动调度、立即触发是独立动作。支持组合预览，每一步单独检查权限。新建默认停止，用户可以明确要求同时启动。
4. 首版使用 TypeScript、Node.js 和 stdio，本地运行。通过 Admin 接口操作，沿用现有账号权限，不直连调度数据库或绕过 Admin 调用执行器。
5. 支持多个环境。所有调用显式传入环境标识，不维护可被其他对话改变的全局当前环境。
6. MCP 返回结构化证据和操作结果。自然语言理解、代码扫描、日志归因由调用方完成。无需另购模型服务。

### 1.1 要解决的问题

| 用户 | 常见问题 | 期望结果 |
|---|---|---|
| 开发者 | Handler 已部署，注册调度任务要反复填写表单 | 一次说明任务意图，核对预览后完成注册 |
| 数据工程师 | Python 脚本没有 Java Handler | 直接选择脚本模式、提交源码并验证保存结果 |
| 运维 | 同名任务分布在多个环境，容易操作错对象 | 每次都能看到目标环境、执行器、任务 ID、影响和权限 |
| 测试 | 手动触发后难以定位这一次的日志 | 返回可追踪的执行记录，无法唯一关联时列出候选 |
| 管理员 | 希望允许日常创建，同时控制上线、脚本发布和删除 | 一份用户掌控的策略，能解释每个动作为什么被允许或拒绝 |

### 1.2 边界

首版不开发新的调度引擎、远程命令终端、通用脚本运行平台或独立用户中心。不在 MCP 主机执行用户提交的脚本，不自动安装解释器。Go、Rust 等第三方执行器按其与 Admin 的协议兼容能力接入，不承诺能从任意语言源码推断注册信息。HTTP、SQL 等业务任务可通过已部署的 Handler 或受支持的脚本实现，不虚构原生运行模式。

### 1.3 成功标准

- 新用户在具备可用 Admin、账号和执行器的前提下，按文档在 10 分钟内完成连接、创建停止状态任务和查询验证。发布前邀请至少 5 人试用，目标至少 4 人独立完成。
- 对每个声明支持的 Admin 与执行器组合，兼容矩阵内的必测用例全部通过。所有拒绝用例均无上游写请求。
- 每次写操作都有请求编号和可核对的结果。超时、失败、部分完成可明确区分。
- 默认关闭遥测。通过自愿反馈、公开 Issue、安装测试和匿名汇总的发布数据评估采用情况。Star 作为传播参考。

## 2. 任务模型与兼容性

参考项目的 add_job 将 glueType 固定为 BEAN，并要求 executorHandler。新项目拆分三个独立维度。

| 维度 | 字段 | 作用 |
|---|---|---|
| 执行位置 | environment、jobGroup | 定位调度中心和执行器组 |
| 运行方式 | glueType、executorHandler 或 glueSource | 决定任务如何执行 |
| 调度方式 | scheduleType、scheduleConf | 决定何时触发 |

### 2.1 运行模式覆盖

以下为上游当前源码中的模式，实际支持按版本验证。P0 必须建模全部模式、支持查询和预览。至少一组实测环境须完成 BEAN、Shell、Python 3、Node.js 的端到端验收。其余模式的完整读写与触发验证列为 P1，未验证组合明确标记。

| Admin 枚举 | 界面名称 | 输入 | 执行条件 |
|---|---|---|---|
| BEAN | 已注册 Handler | executorHandler | 执行器注册对应名称，无需上传源码 |
| GLUE_GROOVY | GLUE(Java) | Groovy 源码 | 执行器支持 Groovy |
| GLUE_SHELL | Shell | 脚本正文 | bash |
| GLUE_PYTHON | Python 3 | 脚本正文 | python3 |
| GLUE_PYTHON2 | Python 2 | 脚本正文 | 上游使用 python 命令，需确认实际版本，作为旧系统兼容项 |
| GLUE_NODEJS | Node.js | 脚本正文 | node |
| GLUE_PHP | PHP | 脚本正文 | php |
| GLUE_POWERSHELL | PowerShell | 脚本正文 | pwsh |

- 创建时必须明确运行模式。只提供 Handler 名时客户端可建议 BEAN，最终请求须携带明确枚举。禁止静默回退到 BEAN。
- BEAN 要求非空 Handler，禁止同时提交源码。GLUE 要求非空源码，禁止要求用户填写占位 Handler。适配层按具体 Admin 版本处理模板初始化和源码保存。
- 更新时保留原模式。首版禁止原地切换模式，建议创建停止状态的新任务后单独切换调度。未知模式只展示可读字段，禁止可能丢失配置的写回。
- 管理端支持某模式、目标执行器支持该模式、机器有解释器是三个独立判断。能力状态为 supported、unsupported、unknown，附判断依据。在线地址不能证明运行时可用。
- 无法确认运行时时可按策略保存停止状态任务并提示风险，启动或触发需用户明确确认且策略允许。明确不支持的操作直接拒绝。禁止通过试跑用户脚本探测能力。

### 2.2 调度与公共字段

| 字段组 | 要求 |
|---|---|
| 基础 | 环境、执行器组 ID、任务描述、负责人必填。告警邮箱可选 |
| 调度 | 支持目标版本提供的 CRON、FIX_RATE、NONE。CRON 调用 Admin 预演，FIX_RATE 要求正整数秒，NONE 不接受调度表达式 |
| 执行 | 参数、路由策略、阻塞策略、超时秒数、失败重试次数、过期策略、子任务 ID |
| 源码 | 运行模式、源码、变更说明、可用时的版本号或摘要。读取正文和读取元数据分别授权 |
| 状态 | 调度启停、上次和下次触发时间、执行结果分别返回。停止调度不代表终止运行实例 |

默认值由版本适配器显式提供并展示。建议重试 0 次、串行阻塞、过期不补偿。超时为 0 时解释目标版本语义。预演返回时区与未来 5 次时间，时区不明时明确提示，禁止自行套用客户端时区。NONE 可手动触发，不提供启动周期调度。更新时区分字段缺失、显式清空和数字 0。

### 2.3 版本适配

首轮候选测试线为 2.4.x 和 3.x，各选定具体发布标签后记录 Admin、执行器、镜像、运行时和测试日期。先打通用户实际使用的版本。未完成验证前不宣传全版本兼容。

- 适配器负责登录、会话、分页、详情、任务表单、源码版本、触发、日志与错误映射。优先使用受支持的接口，依赖管理页面内部接口时注明版本风险。
- 通过用户指定版本和无副作用的能力探测选择适配器。版本冲突时展示证据，禁止猜测写入格式。
- 详情接口不可用时可分页查找。达到扫描上限返回 SEARCH_INCOMPLETE。列表字段不完整时禁止整表单更新。
- 每个版本分别记录查询、创建、修改、脚本发布、启停、日志和执行器管理能力。维护 docs/compatibility.md。

### 2.4 上游差异基线（标签源码核对，未经联调）

下表列出抽样标签，路径相对 Admin 上下文。不能据此推断中间版本的切换点，也不能推断厂内分支。Admin 与执行器可以分别升级，运行模式按目标执行器组核对。

| 上游标签 | 登录 POST | 任务新增、删除（/jobinfo 下） | 任务分页 | 日志正文返回类型 | 同标签执行器 GLUE_PYTHON |
|---|---|---|---|---|---|
| 2.4.2 | /login | /add、/remove | start、length，Map | ReturnT<LogResult> | python |
| 3.0.0 | /login | /add、/remove | start、length，Map | ReturnT<LogResult> | python |
| 3.3.2 | /auth/doLogin | /insert、/delete | offset、pagesize，Response 包装 PageModel | Response<LogResult> | python3，另有 GLUE_PYTHON2 |
| 3.5.0 | /auth/doLogin | /insert、/delete | offset、pagesize，Response 包装 PageModel | Response<LogData> | python3，另有 GLUE_PYTHON2 |

上游 Java 类型名变化不必然表示 JSON 字段变化。四个样本均有 /jobcode/save，保存后的源码回读与版本历史仍要分别测试。表 2.1 的解释器名称以 3.5.0 为基准。老版本 python 命令实际指向未知，不能承诺 Python 3。

**适配规则**

- 按登录、分页、任务写入、脚本保存、日志解码分别建立接口契约。每个精确标签引用一组已验证契约，共享相同实现。不要按主版本直接分派。
- 每个环境可声明 adminVersion，每个组可声明 executorVersion 及运行时信息。用户声明与实测证据分别展示，混合版本组按共同能力处理。无法可靠识别时提示用户指定版本。
- 禁止通过新增、删除或触发探测版本。写请求失败不得改用另一条路径重试。上游升级、响应结构变化或环境地址变更时重新核验能力并作废旧预览。
- 首轮建议以 2.4.2 和 3.5.0 分别覆盖两组接口。3.0.0、3.3.2 用于契约回归。每个标签记录只读、写入、脚本和执行验收结果，模拟通过不能标为实测支持。

**补充验收（P0）**

| 编号 | 情形 | 通过条件 |
|---|---|---|
| V01 | 同时连接 3.0.0 与 3.3.2 | 登录、创建、删除按对应契约路由，互不串用 |
| V02 | 每组 23 条任务，每页 10 条 | 两种分页取回全部 23 个唯一 ID，无遗漏、无重复 |
| V03 | 3.5.0 Admin 配旧执行器 | 不将 python 自动认定为 Python 3，不在不支持的组发布 GLUE_PYTHON2 |
| V04 | 日志跨页和源码保存 | 分别校验日志游标、结束标记、源码回读和无权限响应 |
| V05 | 计划批准后 Admin 升级或代理返回 HTML | 原计划失效，不重放写请求，提示重新核验 |

源码索引（各标签同目录的 JobLogController、JobCodeController 可交叉核对）

- 2.4.2 [任务](https://github.com/xuxueli/xxl-job/blob/2.4.2/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/JobInfoController.java) · [登录](https://github.com/xuxueli/xxl-job/blob/2.4.2/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/IndexController.java) · [日志](https://github.com/xuxueli/xxl-job/blob/2.4.2/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/JobLogController.java) · [运行模式](https://github.com/xuxueli/xxl-job/blob/2.4.2/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- 3.0.0 [任务](https://github.com/xuxueli/xxl-job/blob/3.0.0/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/JobInfoController.java) · [登录](https://github.com/xuxueli/xxl-job/blob/3.0.0/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/IndexController.java) · [日志](https://github.com/xuxueli/xxl-job/blob/3.0.0/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/JobLogController.java) · [运行模式](https://github.com/xuxueli/xxl-job/blob/3.0.0/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- 3.3.2 [任务](https://github.com/xuxueli/xxl-job/blob/3.3.2/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/biz/JobInfoController.java) · [登录](https://github.com/xuxueli/xxl-job/blob/3.3.2/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/base/LoginController.java) · [日志](https://github.com/xuxueli/xxl-job/blob/3.3.2/xxl-job-admin/src/main/java/com/xxl/job/admin/controller/biz/JobLogController.java) · [运行模式](https://github.com/xuxueli/xxl-job/blob/3.3.2/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- 3.5.0 [任务](https://github.com/xuxueli/xxl-job/blob/3.5.0/xxl-job-admin/src/main/java/com/xxl/job/admin/business/controller/JobInfoController.java) · [登录](https://github.com/xuxueli/xxl-job/blob/3.5.0/xxl-job-admin/src/main/java/com/xxl/job/admin/framework/controller/LoginController.java) · [日志](https://github.com/xuxueli/xxl-job/blob/3.5.0/xxl-job-admin/src/main/java/com/xxl/job/admin/business/controller/JobLogController.java) · [运行模式](https://github.com/xuxueli/xxl-job/blob/3.5.0/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)

## 3. 授权与用户控制

### 3.1 谁来授权

本地版由拥有配置文件的用户决定权限，团队版由管理员设置上限，使用者可进一步收窄。有效权限取 Admin 账号、MCP 策略和本次用户授权的交集。Admin 最终裁决其账号权限。MCP 的环境限制只约束经本服务发起的请求。

首次配置提供“日常管理”“完整管理”“自定义”“仅查询”四种预设。推荐日常管理，用户显式选择后保存。未配置时返回配置引导，禁止自动获得写权限。用户可按动作选择持续允许、每次确认、禁止。模型不得通过 MCP 修改策略、增加环境、替换凭证或批准自己的请求。

| 动作 | 日常管理建议 | 完整管理建议 |
|---|---|---|
| 任务、执行器、脱敏日志查询 | 允许 | 允许 |
| 创建停止状态的 Handler 任务 | 允许 | 允许 |
| 更新已停止任务的普通字段 | 允许 | 允许 |
| 修改运行中任务、启停、手动触发 | 确认 | 允许 |
| 读取源码、发布或修改脚本 | 确认 | 确认 |
| 删除、批量写入、指定机器触发 | 禁止 | 确认 |
| 修改授权、配置凭证 | 仅本地配置 | 仅本地配置 |

创建或修改脚本需同时具备对应的任务写权限与 script.write。更新已启用任务的脚本可能在下一次调度时执行。允许创建 Handler 任务时也要考虑该 Handler 可接受的参数范围。

这些是可编辑的预设。用户可自行放开或限制具体动作。“自定义”从空白策略开始，“仅查询”仅允许查看已授权的任务、执行器与脱敏日志。读取原始参数、未脱敏日志与源码均独立授权。

### 3.2 配置示例

~~~yaml
environments:
  test:
    url: https://test.example.com/xxl-job-admin
    usernameEnv: XXL_TEST_USER
    passwordEnv: XXL_TEST_PASSWORD
    allowedGroups: [12, 15]
    policy:
      allow: [job.read, executor.read, log.read, job.create, job.updateStopped]
      confirm: [script.write, script.read, job.trigger, job.start, job.stop]
      deny: [job.delete, executor.write]
  prod:
    url: https://prod.example.com/xxl-job-admin
    usernameEnv: XXL_PROD_USER
    passwordEnv: XXL_PROD_PASSWORD
    allowedGroups: [21]
    policy:
      allow: [job.read, executor.read, log.read]
      confirm: [job.create, job.updateStopped, job.updateRunning, script.write, job.start, job.stop, job.trigger]
      deny: [job.delete, executor.write, job.triggerAddress]
~~~

冲突时执行禁止优先，其次确认，最后允许。未列出的动作拒绝。空执行器列表表示无授权，全部组需显式配置。按 ID 访问时也必须验证资源归属。日志、源码、子任务、复制目标和批量项目均需逐项检查。限制组的用户不得通过聚合数量推断无权资源。

### 3.3 确认流程

1. 生成预览，显示环境、组、目标 ID、当前状态、差异、脚本摘要、可能影响和所需权限。用户可以在可信界面查看完整待发布脚本。
2. 对允许的动作直接按策略提交。需确认的动作生成短期待批准请求，草案有效期 5 分钟。
3. 本地版通过独立本地审批界面确认，绑定发起会话、环境、目标、完整参数摘要、资源版本和策略版本。服务端保存批准状态，调用方仅获得请求编号。禁止使用模型可自行填写的 confirmed=true 作为授权。
4. 执行前重新验证策略、目标和快照。拒绝、过期、参数更改、目标变化、策略撤销均使批准失效。一次批准仅可消费一次。没有可信确认通道时返回 APPROVAL_REQUIRED，不降级放行。
5. 若客户端也拥有同一系统账号的任意文件或命令权限，本地配置无法构成强隔离。需要强隔离的团队应将策略、审批和凭证部署到调用方不可写的独立服务。

## 4. 核心业务流程

### 4.1 创建任务（P0）

用户请求“在测试环境的数据执行器上创建 Python 3 每日汇总任务，每天凌晨 2 点运行，先不要启动”。

1. 客户端取得用户指定脚本内容，选择环境，查询执行器组。重名时展示 ID 并要求明确选择。
2. 检查模式、调度参数、执行器能力和权限。按组、描述、Handler 或脚本摘要提示疑似重复项。相同 Handler 可有不同参数和计划，不强制全局唯一。
3. 返回预览，列出未来触发时间、默认值和风险。创建脚本任务同时要求 job.create 与 script.write。
4. 授权通过后创建停止状态任务。若 Admin 分步保存源码，则写入并回读比对，确认目标源码生效前禁止启动。
5. 返回任务 ID、环境、实际状态、源码核验结果和下一步。若创建成功但源码保存失败，返回 PARTIAL_SUCCESS 和已创建 ID，保留停止状态，支持按 ID 续做，禁止盲目重建或自动删除。
6. 用户要求同时启动时额外检查 job.start。组合操作应在提交前展示全部步骤和缺失权限，禁止未经同意只执行部分计划。

### 4.2 修改、复制与删除（P0）

- 修改采用读取、合并、校验、预览、写回、回读。更新前比对快照，检测并发变化返回 CONFLICT。上游不提供原子条件写入时披露剩余竞争风险。
- 运行中任务修改参数、Handler、调度或源码会影响后续执行，预览必须说明。脚本变更携带版本说明，独立检查 script.write。
- 复制默认同环境、停止状态，不继承历史日志、运行状态和任务 ID。复制源码同时检查源读取、目标写入权限。
- 删除必须明确目标 ID，展示依赖和状态。运行中先单独停止调度，无法确认依赖时提示。禁止仅凭模糊名称删除。删除后回查，明确无法自动恢复历史记录。

### 4.3 触发与诊断（P0）

- 立即运行与开启周期调度分别授权。覆盖参数只用于本次。指定机器需额外授权，且地址必须来自目标执行器已登记的允许列表。
- 区分“请求已受理”“调度成功”“执行成功”。若 Admin 未返回日志 ID，按任务、触发时间与执行地址查询候选，多条匹配不得断言属于本次。
- 分页读取日志，支持行号游标、结束标记、截断提示。返回失败阶段、错误摘要、时间、日志 ID 和可验证证据。推断原因与事实分开。
- 默认不自动重跑失败任务。用户明确重跑时提示重复业务影响，并重新检查触发权限。

### 4.4 跨环境迁移与批量操作（P1）

按源环境、目标环境、组映射和选定任务生成差异清单。禁止直接复用源 ID、机器地址、密钥和子任务 ID。按目标环境重新映射，无法匹配的项目阻塞。默认只创建缺失任务并保持停止，覆盖需明确字段范围。首次建议上限 20 项，逐项授权，支持停止后续操作、按项重试及结果导出。不得宣称跨环境事务回滚。

### 4.5 巡检、执行器及后续能力

- P1 健康巡检支持离线组、连续失败、耗时趋势、长期未执行和任务重叠。返回时间窗、样本量、统计口径和缺失数据。无日志时区分无权限、超过保留期和确实未运行。
- P1 执行器组新增、修改和删除独立授权。删除前检查关联任务，禁用存在依赖的删除。组管理不负责部署机器。
- P1 支持 GLUE 版本历史、差异和恢复，前提是目标版本具备相应能力。恢复视为一次新的脚本发布。
- P2 团队远程服务、按成员授权、外部审批、依赖图和配置备份。远程服务上线前单独评审身份认证、会话隔离和凭证托管。

## 5. MCP 接口契约

工具名为建议值。所有业务工具要求 environment。列表默认每页 20 项，最大 100 项。时间使用带偏移量的 ISO 8601。涉及 ID 时使用正整数。写请求携带 requestId，工具输入采用严格 Schema，未知字段报错。

| 优先级 | 工具 | 关键输入 | 主要输出 |
|---|---|---|---|
| P0 | list_environments | 无 | 可见环境别名和授权摘要 |
| P0 | check_connection | environment | 登录状态、版本证据、能力和限制 |
| P0 | list_executors / get_executor | 分页、名称或组 ID | 执行器组、注册方式、在线状态 |
| P0 | list_jobs / get_job | 组、描述、状态、Handler 或任务 ID | 授权范围内的任务、配置快照 |
| P0 | preview_schedule | scheduleType、scheduleConf | 校验结果、时区和未来触发时间 |
| P0 | create_job | 任务模型、dryRun | 创建计划或新任务 ID |
| P0 | update_job | jobId、patch、expectedRevision | 字段差异、回读结果 |
| P0 | copy_job | jobId、目标组、覆盖字段 | 新任务 ID 和状态 |
| P0 | get_script / update_script | jobId、更新时提供源码、变更说明和版本 | 源码或发布结果 |
| P0 | start_job / stop_job | jobId | 最新调度状态 |
| P0 | trigger_job | jobId、可选参数和执行地址 | 受理状态、日志关联信息 |
| P0 | delete_job | jobId、expectedRevision | 删除结果 |
| P0 | list_job_logs / get_job_log | 时间范围、状态、任务 ID 或日志 ID、行号 | 记录、正文片段、下一游标 |
| P0 | get_operation / apply_operation | operationId | 操作状态或执行已批准计划 |
| P1 | compare_jobs / migrate_jobs | 源、目标、映射、冲突规则 | 差异清单、逐项结果 |
| P1 | batch_jobs / health_check | 目标范围、动作或时间窗 | 逐项报告、统计证据 |
| P1 | create_executor / update_executor / delete_executor | 执行器组字段或 ID | 变更结果 |
| P1 | list_script_versions / restore_script | jobId、历史版本 | 历史记录或恢复结果 |

所有写工具支持 dryRun，默认 true。客户端可在用户已明确表达执行意图且策略允许时直接传 false。dryRun 不产生业务写入，不隐含批准。apply_operation 只能执行服务端已有的原始计划，无权改变审批状态。审批由独立界面完成。

### 5.1 创建 Python 任务的预览请求

~~~json
{
  "environment": "test",
  "jobGroup": 12,
  "jobDesc": "每日汇总演示",
  "author": "data-team",
  "glueType": "GLUE_PYTHON",
  "glueSource": "print('daily summary demo')",
  "glueRemark": "首次发布",
  "scheduleType": "CRON",
  "scheduleConf": "0 0 2 * * ?",
  "startAfterCreate": false,
  "dryRun": true,
  "requestId": "demo-001"
}
~~~

### 5.2 预览结果示例（节选，模拟数据）

~~~json
{
  "status": "PREVIEW",
  "requestId": "demo-001",
  "environment": "test",
  "target": {"jobGroup": 12, "glueType": "GLUE_PYTHON"},
  "requiredPermissions": ["job.create", "script.write"],
  "decision": "confirm",
  "steps": ["create_stopped", "save_script", "verify"],
  "runtime": {"state": "unknown", "requires": "python3"},
  "warnings": ["目标机器的 Python 3 运行时尚未验证"],
  "changed": false
}
~~~

### 5.3 状态、幂等与失败处理

标准响应包含 status、requestId、environment、target、data、warnings、error。写入附 operationId、每步结果和核验状态。MCP 工具失败返回 isError 和结构化错误，禁止将业务失败包装为成功。

| 状态或错误 | 客户端处理 |
|---|---|
| PREVIEW / APPROVAL_REQUIRED | 展示变更或引导用户打开可信审批界面 |
| SUCCEEDED / ACCEPTED | 分别表示已核验完成、上游已受理 |
| PERMISSION_DENIED / AUTH_FAILED | 提示缺失权限或账号问题，不泄露凭证 |
| INVALID_INPUT / AMBIGUOUS_TARGET | 指出错误字段或允许选择的候选对象 |
| UNSUPPORTED_CAPABILITY / SEARCH_INCOMPLETE | 解释版本限制或范围，禁止据此自动创建重复任务 |
| CONFLICT / APPROVAL_EXPIRED | 重新获取快照或申请批准 |
| PARTIAL_SUCCESS | 返回已完成步骤、资源 ID 和可续做步骤 |
| UNKNOWN_RESULT | 请求可能已提交，先查证，无法核实时交由用户判断 |

同环境、身份、工具和 requestId 的提交使用持久化去重记录，建议保存 24 小时。相同内容返回已有状态，不同内容返回冲突。预览不消耗提交编号。提交前记录执行中状态，进程重启后仍能识别待核验请求。读取可有限重试。写入、触发请求在响应丢失或会话失效后不得直接重放，先查询结果。上游缺乏幂等保证时无法承诺恰好一次执行。

## 6. 非功能需求

- 凭证通过环境变量或系统凭证库提供。不同环境、账号分别维护 Cookie。默认校验 TLS，禁止将凭证转发到其他主机。只访问用户预配置的 Admin 地址。
- 审计记录时间、环境、身份、动作、资源 ID、申请与审批结果、脱敏差异、请求编号、耗时和错误码。默认本地保留 30 天，可配置。不得写入密码、Cookie、原始脚本、完整日志或敏感参数。
- 日志、任务描述、代码注释属于外部数据，禁止将其作为授权指令。日志正文默认单次最多 64 KiB，超出提供游标。提示用户返回给客户端的数据可能进入所选模型上下文，脱敏不能保证识别全部业务秘密。
- 默认单次 HTTP 超时 15 秒，可配置。批量并发默认 3。分页有界，支持取消后续请求。取消不会撤回上游已接受的动作。
- stdio 的标准输出只承载 MCP 协议，诊断信息写入标准错误。错误具备稳定代码和可读中文说明。英文文档使用同一字段名。
- 按职责拆分 MCP 工具层、操作计划与授权层、版本适配层、Admin 客户端、审计与状态存储。所有写入口共用相同授权与核验逻辑。

## 7. 发布验收清单

| 编号 | 场景 | 通过条件 |
|---|---|---|
| A01 | 非 Java 项目创建 Handler 任务 | 只提供已注册名称可成功，无需注解或源码扫描 |
| A02 | 创建 Shell、Python 3、Node.js 任务 | 无 Handler 也能保存，回读源码一致，测试执行器触发成功且可查日志 |
| A03 | 其余四种模式 | P0 能正确识别、预览及报告兼容状态，P1 逐个验证创建、编辑、触发、日志 |
| A04 | 不支持的运行模式或未知版本 | 明确错误或限制，无静默模式替换、无破坏性写回 |
| A05 | 无权用户按 ID 查询其他组任务、日志或源码 | 拒绝且不暴露内容，批量入口同样生效 |
| A06 | 允许创建但禁止启动 | 可创建停止任务，组合请求在执行前提示缺失权限 |
| A07 | 仅有 job.create 尝试上传脚本 | 缺少 script.write 时无任何上游业务写入 |
| A08 | 拒绝、过期、重复、改参数或跨会话批准 | 全部失败，已批准的原请求只可执行一次 |
| A09 | 只修改 Cron | 原 Handler、脚本、路由、参数、重试及子任务保持不变 |
| A10 | 修改前其他用户已更新配置 | 检测冲突并重新预览，不覆盖已知变化 |
| A11 | 上游创建成功、保存脚本失败 | 返回已建 ID，保持停止，续做不重复创建 |
| A12 | 触发超时并重发同一请求 | 标记待核验，无第二次自动触发 |
| A13 | 重名与跨环境同 ID | 明确环境及组，禁止误选和 Cookie 串用 |
| A14 | CRON、固定间隔、无调度 | 正确验证，预演说明时区，NONE 仍允许授权手动触发 |
| A15 | 大日志、敏感字段及内嵌指令 | 分页脱敏，不执行日志中的指令，审计无明文秘密 |
| A16 | 干运行及禁止策略 | Admin 业务写入次数为零 |
| A17 | 真实 Admin 账号无修改权限 | MCP 无法扩大权限，准确报告失败 |
| A18 | 跨环境迁移（P1） | 不复制源机器地址和凭证，逐项报告冲突与成功 ID |

测试分层包括参数和策略单测、Mock Admin 异常注入、真实 Admin 与隔离执行器集成测试、至少两种 MCP 客户端安装验证。发布页附测试记录，区分模拟验证和真实验证。所有破坏性测试限于可重建测试环境。

## 8. 里程碑与开源发布

| 版本 | 交付和退出条件 |
|---|---|
| 内部原型 | 确定版本组合，验证登录、源码保存、任务回读、审批与幂等原型 |
| v0.1 | P0 验收通过，提供 npm 安装方案、双语快速开始和本地示例 |
| v0.2 | 补齐其余模式验证、脚本历史与执行器组管理，公布实测矩阵 |
| v0.3 | 跨环境对比与迁移、批量操作、巡检和失败证据汇总 |
| v1.0 | P1 验收通过，冻结工具契约，发布升级说明和兼容承诺 |
| 后续 | 按社区反馈评估 Docker、Streamable HTTP、团队授权与审批 |

### 8.1 开源准备

- 仓库建议提供 README、README.zh-CN、LICENSE、CONTRIBUTING、SECURITY、CHANGELOG、兼容矩阵、配置模板、Issue 模板和脱敏示例数据。
- 项目采用 Apache-2.0。若复用参考项目的实质性代码，保留原 MIT 版权声明与许可文本，记录来源。不得将参考项目作者的版权声明替换为自己的署名。
- 发布前核对 npm 包名、GitHub 仓库名和安装命令。先发布可安装包，再提交官方 MCP Registry。首页注明非官方项目。
- 演示建议以“创建 Python 任务 → 手动执行 → 查看日志 → 调整调度”为主线，再展示已有 Handler 创建与生产授权拦截。演示使用隔离环境和模拟业务数据。

### 8.2 待作者拍板

| 决策 | 本稿建议 | 影响阶段 |
|---|---|---|
| 第一组真实 Admin 与执行器版本 | 优先作者现有测试环境，锁定具体标签 | 原型 |
| 本地确认界面 | 独立本地审批窗口，避免占用 stdio | 原型 |
| 首发模式 | BEAN、Shell、Python 3、Node.js 完整实测，其余明确标记 | v0.1 |
| 许可证与发布名 | Apache-2.0，发布前核验 @luzifylu/xxl-job-mcp | 首次公开前 |

## 9. 依据与参考

- [XXL-JOB 上游运行模式枚举](https://github.com/xuxueli/xxl-job/blob/HEAD/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java) 用于确认模式名称和解释器命令。默认分支会变化，发布测试需锁定标签。
- [XXL-JOB 上游仓库](https://github.com/xuxueli/xxl-job) 用于核对版本与实现。
- [参考项目工具注册](https://github.com/shaguocgl/mcp-xxl-job/blob/HEAD/src/server.ts) 与 [任务默认值](https://github.com/shaguocgl/mcp-xxl-job/blob/HEAD/src/models.ts) 用于核对创建时的 BEAN 限制。
- [参考项目 MIT 许可证](https://github.com/shaguocgl/mcp-xxl-job/blob/HEAD/LICENSE)、[Apache-2.0](https://choosealicense.com/licenses/apache-2.0/) 和 [MCP Registry](https://modelcontextprotocol.io/registry/about) 用于开源与发布准备。



