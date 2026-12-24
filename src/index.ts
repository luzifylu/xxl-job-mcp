#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { describeVersions, versions } from "./profiles.js";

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
await server.connect(new StdioServerTransport());
