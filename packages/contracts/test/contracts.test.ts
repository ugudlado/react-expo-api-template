import { describe, expect, it } from "vitest";
import {
  ListAnnouncementsResponseSchema,
  PublishAnnouncementInputSchema,
  RefreshInputSchema,
  RegisterInputSchema
} from "../src/index.js";
import { z } from "zod";

const user = {
  id: "7e3ebf06-46e2-4dd0-b4fa-2fef77b3e4b4",
  email: "admin@example.test",
  role: "admin" as const,
  createdAt: "2026-01-01T00:00:00.000Z"
};

describe("transport contracts", () => {
  it("validates credentials and rejects malformed boundary input", () => {
    expect(
      RegisterInputSchema.parse({
        email: "user@example.test",
        password: "password"
      })
    ).toEqual({ email: "user@example.test", password: "password" });
    expect(
      RegisterInputSchema.safeParse({ email: "nope", password: "short" })
        .success
    ).toBe(false);
    expect(RefreshInputSchema.safeParse({ refreshToken: "" }).success).toBe(
      false
    );
  });

  it("represents announcement responses as strict JSON-schema-compatible data", () => {
    expect(
      ListAnnouncementsResponseSchema.parse({
        announcements: [
          {
            id: "7e3ebf06-46e2-4dd0-b4fa-2fef77b3e4b5",
            title: "Hello",
            body: "World",
            publishedAt: "2026-01-01T00:00:00.000Z",
            author: user
          }
        ]
      })
    ).toHaveProperty("announcements.0.author", user);
    expect(
      PublishAnnouncementInputSchema.safeParse({
        title: "Hello",
        body: "World",
        extra: true
      }).success
    ).toBe(false);
    expect(
      z.toJSONSchema(PublishAnnouncementInputSchema, {
        target: "draft-07",
        io: "input"
      })
    ).toMatchObject({ type: "object" });
  });
});
