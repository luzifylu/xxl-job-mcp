import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { versions } from "./profiles.js";

const server = {
  command: process.execPath,
  args: [fileURLToPath(new URL("./index.js", import.meta.url))],
};
const [from = "2.4.2", to = "3.5.0"] = process.argv.slice(2);
if (from === "--config") {
  console.log(JSON.stringify({ mcpServers: { "xxl-job": server } }, null, 2));
} else {
  const client = new Client({ name: "xxl-job-demo", version: "1.0.0" });
  try {
    await client.connect(new StdioClientTransport(server));
    const result = await client.callTool({
      name: "compare_runtimes",
      arguments: { from, to },
    });
    if (result.isError) {
      console.error("Choose two executor tags:", versions.join(", "));
      process.exitCode = 1;
    } else {
      console.log(JSON.stringify(result.structuredContent, null, 2));
    }
  } finally {
    await client.close();
  }
}
