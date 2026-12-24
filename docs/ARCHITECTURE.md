# Architecture

The stdio entry point validates exact tags with Zod and calls a pure profile function. It takes no credentials.

For live tools, resolve the environment and authorized resource scope before selecting a version-specific Admin adapter. Keep session state per environment and account. Check permissions again before each write. Verify results by reading back state. Never retry an ambiguous write against an alternative route.
