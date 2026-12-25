# Architecture

The stdio entry point validates exact tags with Zod and calls a pure profile function. It takes no credentials.

For live tools, resolve the environment and authorized resource scope before selecting a version-specific Admin adapter. Keep session state per environment and account. Check permissions again before each write. Verify results by reading back state. Never retry an ambiguous write against an alternative route.

Admin tools register when XXL_JOB_ENVIRONMENTS is configured. Each alias owns its HTTP session. In-memory plans are single-use and expire after five minutes. Action grants are static for the server lifetime. There is no separate approval authority.
Optional confirmWrites requests form elicitation on the connected client before committing a plan. Version history is parsed from Admin HTML without executing it. Only stopped tasks can be edited.
