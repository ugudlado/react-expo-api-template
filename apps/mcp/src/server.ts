import { McpServer } from "@modelcontextprotocol/server";
import type { ApiClient } from "@starter/api-client";
import {
  ListAnnouncementsResponseSchema,
  PublishAnnouncementInputSchema,
  PublishAnnouncementResponseSchema
} from "@starter/contracts";

type ToolResult = {
  content: [{ type: "text"; text: string }];
  structuredContent?: unknown;
  isError?: true;
};

const result = (data: unknown): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data) }],
  structuredContent: data
});

const failure = (error: unknown): ToolResult => ({
  content: [
    {
      type: "text",
      text: error instanceof Error ? error.message : "Request failed"
    }
  ],
  isError: true
});

export const createToolHandlers = (api: ApiClient) => ({
  listAnnouncements: async (): Promise<ToolResult> => {
    try {
      return result(await api.listAnnouncements());
    } catch (error) {
      return failure(error);
    }
  },
  publishAnnouncement: async (input: unknown): Promise<ToolResult> => {
    try {
      return result(
        await api.publishAnnouncement(
          PublishAnnouncementInputSchema.parse(input)
        )
      );
    } catch (error) {
      return failure(error);
    }
  }
});

export const createServer = (api: ApiClient) => {
  const server = new McpServer({
    name: "typescript-app-starter",
    version: "0.0.0"
  });
  const tools = createToolHandlers(api);

  server.registerTool(
    "list_announcements",
    {
      title: "List announcements",
      description: "List announcements available to the authenticated user.",
      outputSchema: ListAnnouncementsResponseSchema
    },
    tools.listAnnouncements
  );
  server.registerTool(
    "publish_announcement",
    {
      title: "Publish announcement",
      description: "Publish an announcement as an administrator.",
      inputSchema: PublishAnnouncementInputSchema,
      outputSchema: PublishAnnouncementResponseSchema
    },
    tools.publishAnnouncement
  );

  return server;
};
