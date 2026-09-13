import type {
  Announcement,
  PublishAnnouncementInput,
  User
} from "@starter/contracts";

import type { Deps } from "../deps.js";
import { forbidden } from "../errors.js";
import type { AuthenticatedUser } from "./auth.js";

const author = (row: {
  authorId: string;
  authorEmail: string;
  authorRole: "user" | "admin";
  authorCreatedAt: string;
}): User => ({
  id: row.authorId,
  email: row.authorEmail,
  role: row.authorRole,
  createdAt: row.authorCreatedAt
});

export const listAnnouncements = async (
  deps: Pick<Deps, "announcements">
): Promise<Announcement[]> => {
  const rows = await deps.announcements.list();
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    publishedAt: row.publishedAt,
    author: author(row)
  }));
};

export const publishAnnouncement = async (
  deps: Pick<Deps, "announcements" | "clock" | "createId">,
  actor: AuthenticatedUser,
  input: PublishAnnouncementInput
): Promise<Announcement> => {
  if (actor.role !== "admin") throw forbidden("Admin role required");
  const publishedAt = deps.clock().toISOString();
  const created = await deps.announcements.create({
    id: deps.createId(),
    authorId: actor.id,
    title: input.title,
    body: input.body,
    publishedAt
  });
  return {
    id: created.id,
    title: created.title,
    body: created.body,
    publishedAt: created.publishedAt,
    author: actor
  };
};
