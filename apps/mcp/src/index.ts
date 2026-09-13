import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createApiClient } from "@starter/api-client";
import { createServer } from "./server.js";

const accessToken = process.env.MCP_ACCESS_TOKEN;

if (!accessToken) {
  console.error("MCP_ACCESS_TOKEN is required");
  process.exitCode = 1;
} else {
  const api = createApiClient({
    baseUrl: process.env.API_BASE_URL ?? "http://localhost:3000",
    clientPlatform: "mobile",
    getAccessToken: () => accessToken
  });

  void serveStdio(() => createServer(api));
  console.error("typescript-app-starter MCP server running on stdio");
}
