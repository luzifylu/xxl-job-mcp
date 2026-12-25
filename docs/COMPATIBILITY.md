# Compatibility

| Tag | Admin create route | Executor Python command | Evidence |
| --- | --- | --- | --- |
| 2.4.2 | /jobinfo/add | python | Live Admin + BEAN |
| 3.0.0 | /jobinfo/add | python | Source only |
| 3.3.2 | /jobinfo/insert | python3 | Source only |
| 3.5.0 | /jobinfo/insert | python3 | Live Admin + BEAN |

Select Admin and executor tags independently. Mixed-version deployments have not been tested. See [PRD §2.4](PRD.md) for source links. Add exact tags after review and regression tests. Announce planned removals before a major release.

## Executor source evidence
- [2.4.2 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/2.4.2/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- [3.0.0 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/3.0.0/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- [3.3.2 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/3.3.2/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- [3.5.0 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/3.5.0/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)

Admin tools use explicit 2.4.2 and 3.5.0 contracts, tested against mock HTTP endpoints through stdio. CI uses mocks. The live checks below were run separately.

## Live checks at 2688935

Each run used an isolated MySQL 8.0.34 database seeded with the corresponding upstream schema, the Admin web interface at /xxl-job-admin, and a minimal Java executor registering a synthetic Handler with the matching xxl-job-core. The client used MCP stdio throughout.

| Admin | Build | BEAN trigger / handle | GLUE persistence |
| --- | --- | --- | --- |
| 2.4.2 | Maven build of upstream tag 2.4.2 | 200 / 200 | 6 modes |
| 3.5.0 | xuxueli/xxl-job-admin:3.5.0 | 200 / 200 | 7 modes |

1. List groups and jobs, preview five Cron times and query log metadata.
2. Create a stopped task per mode. Verify ID, name, schedule, Handler or stored source. Change the stopped task from Cron to FIX_RATE and read it back.
3. For BEAN only, start and stop scheduling, trigger once and verify both result codes and the executor completion marker.
4. Delete only the newly created tasks and confirm that only seeded jobs remain.

Both tags stored Groovy, Shell, Python, Node.js, PowerShell and PHP source. The 3.5.0 run also stored GLUE_PYTHON2. This first run checked storage only. See the follow-up execution checks below. Automatic periodic firing, third-party executors, proxy authentication and mixed versions remain unverified. The Python commands in the table come from source inspection.

## Script execution and log retrieval

The follow-up used matching Admin and executor versions. Each test created a stopped task with schedule NONE, triggered it once, checked the callback, fetched logs two lines at a time until end, verified a unique script output and deleted the task. All ten runs returned triggerCode 200 and handleCode 200.

| Runtime | 2.4.2 | 3.5.0 |
| --- | --- | --- |
| Groovy | Passed | Passed |
| Shell (bash) | Passed | Passed |
| Python 3.12.3 | Passed via python alias | Passed via python3 |
| Node.js 18.19.1 | Passed | Passed |
| PHP 8.3.6 | Passed | Passed |
| PowerShell | Storage only | Storage only |
| GLUE_PYTHON2 | Mode absent | Storage only |

Node.js 18 refers to the isolated executor runtime. The MCP server ran on Node.js 24. The test executor mapped python to Python 3, so these runs provide no evidence about Python 2.

## Configuration and version history

Both 2.4.2 and 3.5.0 passed a live same-group test. We patched a stopped task while preserving its original parameters, saved Python source twice, retrieved a historical revision containing literal HTML entities, restored it and checked the third revision against the original source. Copies of BEAN and Python jobs were stopped, without parameters, alert recipients or child IDs. All temporary jobs were deleted. Form approval was tested using an MCP test client, not a specific desktop application.
