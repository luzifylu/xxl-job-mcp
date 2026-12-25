#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { describeVersions, versions } from "./profiles.js";

import { compareRuntimes, runtimeInput } from "./runtime.js";

const server = new McpServer({ name: "xxl-job-mcp", version: "0.0.1-dev.0" });
server.registerTool(
  "describe_versions",
  {
    description:
      "Look up source-level XXL-JOB routes and Python command offline. Does not verify a live server or runtime.",
    inputSchema: {
      adminVersion: z.enum(versions),
      executorVersion: z.enum(versions).optional(),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  async ({ adminVersion, executorVersion }) => {
    const profile = describeVersions(adminVersion, executorVersion);
    return {
      content: [{ type: "text", text: JSON.stringify(profile) }],
      structuredContent: profile,
    };
  },
);
server.registerTool(
  "compare_runtimes",
  {
    description:
      "Compare Python, Python 2 and PowerShell GLUE interpreter commands across executor tags offline. Null means the mode is absent.",
    inputSchema: runtimeInput,
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  async (args) => {
    const data = compareRuntimes(args);
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: data,
    };
  },
);
await server.connect(new StdioServerTransport());
