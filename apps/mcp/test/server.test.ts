import type { ApiClient } from "@starter/api-client";
import { describe, expect, it, vi } from "vitest";
import { createToolHandlers } from "../src/server.js";

const author = {
  id: "018f1c00-0000-7000-8000-000000000001",
  email: "admin@example.com",
  role: "admin" as const,
  createdAt: "2026-01-01T00:00:00.000Z"
};
const announcement = {
  id: "018f1c00-0000-7000-8000-000000000002",
  title: "Maintenance",
  body: "Scheduled maintenance tonight.",
  publishedAt: "2026-01-02T00:00:00.000Z",
  author
};

const api = (overrides: Partial<ApiClient> = {}) =>
  ({
    listAnnouncements: vi
      .fn()
      .mockResolvedValue({ announcements: [announcement] }),
    publishAnnouncement: vi.fn().mockResolvedValue({ announcement }),
    ...overrides
  }) as ApiClient;

describe("MCP announcement tools", () => {
  it("returns announcement data without making a network request", async () => {
    const client = api();
    const output = await createToolHandlers(client).listAnnouncements();

    expect(client.listAnnouncements).toHaveBeenCalledOnce();
    expect(output.structuredContent).toEqual({ announcements: [announcement] });
  });

  it("validates publish input before passing it to the API client", async () => {
    const client = api();
    const output = await createToolHandlers(client).publishAnnouncement({
      title: "Maintenance",
      body: "Scheduled maintenance tonight."
    });

    expect(client.publishAnnouncement).toHaveBeenCalledWith({
      title: "Maintenance",
      body: "Scheduled maintenance tonight."
    });
    expect(output.structuredContent).toEqual({ announcement });
  });

  it("returns tool errors as readable MCP results", async () => {
    const output = await createToolHandlers(
      api({
        listAnnouncements: vi.fn().mockRejectedValue(new Error("Unauthorized"))
      })
    ).listAnnouncements();

    expect(output).toEqual({
      content: [{ type: "text", text: "Unauthorized" }],
      isError: true
    });
  });
});
