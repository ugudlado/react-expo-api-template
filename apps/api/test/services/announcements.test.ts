import { describe, expect, it } from "vitest";

import { publishAnnouncement } from "../../src/services/announcements.js";

const actor = (role: "user" | "admin") => ({
  id: "22222222-2222-4222-8222-222222222222",
  email: "admin@starter.local",
  role,
  createdAt: "2026-01-01T00:00:00.000Z",
  tokenId: "44444444-4444-4444-8444-444444444444",
  familyId: null,
  kind: "web_session"
});

describe("publishAnnouncement", () => {
  it("allows an admin through the service boundary", async () => {
    const announcement = await publishAnnouncement(
      {
        clock: () => new Date("2026-01-02T00:00:00.000Z"),
        createId: () => "55555555-5555-4555-8555-555555555555",
        announcements: {
          create: async (input: {
            id: string;
            title: string;
            body: string;
            publishedAt: string;
          }) => ({
            id: input.id,
            title: input.title,
            body: input.body,
            publishedAt: input.publishedAt
          })
        }
      } as never,
      actor("admin"),
      { title: "Ship", body: "The smallest feature works." }
    );
    expect(announcement.author.role).toBe("admin");
    expect(announcement.publishedAt).toBe("2026-01-02T00:00:00.000Z");
  });

  it("rejects a regular user even when the route is bypassed", async () => {
    await expect(
      publishAnnouncement(
        {
          announcements: {
            create: async () => {
              throw new Error("should not write");
            }
          }
        } as never,
        actor("user"),
        { title: "No", body: "No." }
      )
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
  });
});
