# Compatibility

| Tag | Admin create route | Executor Python command | Evidence |
| --- | --- | --- | --- |
| 2.4.2 | /jobinfo/add | python | Source only |
| 3.0.0 | /jobinfo/add | python | Source only |
| 3.3.2 | /jobinfo/insert | python3 | Source only |
| 3.5.0 | /jobinfo/insert | python3 | Source only |

Select Admin and executor tags independently. No live combinations have been tested. See [PRD §2.4](PRD.md) for source links. Add exact tags after review and regression tests. Announce planned removals before a major release.

## Executor source evidence
- [2.4.2 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/2.4.2/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- [3.0.0 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/3.0.0/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- [3.3.2 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/3.3.2/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)
- [3.5.0 GlueTypeEnum](https://github.com/xuxueli/xxl-job/blob/3.5.0/xxl-job-core/src/main/java/com/xxl/job/core/glue/GlueTypeEnum.java)

Admin tools use explicit 2.4.2 and 3.5.0 contracts, tested against mock HTTP endpoints through stdio. No live deployment verified.
