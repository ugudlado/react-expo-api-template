import type { Kysely } from "kysely";

import { toIsoString, type Database } from "../db/types.js";

export const makeAnnouncementRepository = (db: Kysely<Database>) => ({
  list: async () => {
    const rows = await db
      .selectFrom("announcements")
      .innerJoin("users", "users.id", "announcements.author_id")
      .select([
        "announcements.id",
        "announcements.title",
        "announcements.body",
        "announcements.published_at as publishedAt",
        "users.id as authorId",
        "users.email as authorEmail",
        "users.role as authorRole",
        "users.created_at as authorCreatedAt"
      ])
      .orderBy("announcements.published_at", "desc")
      .execute();
    return rows.map((row) => ({
      ...row,
      publishedAt: toIsoString(row.publishedAt),
      authorCreatedAt: toIsoString(row.authorCreatedAt)
    }));
  },
  create: (input: {
    id: string;
    authorId: string;
    title: string;
    body: string;
    publishedAt: string;
  }) =>
    db
      .insertInto("announcements")
      .values({
        id: input.id,
        author_id: input.authorId,
        title: input.title,
        body: input.body,
        published_at: input.publishedAt
      })
      .returning(["id", "title", "body", "published_at as publishedAt"])
      .executeTakeFirstOrThrow()
      .then((row) => ({ ...row, publishedAt: toIsoString(row.publishedAt) }))
});

export type AnnouncementRepository = ReturnType<
  typeof makeAnnouncementRepository
>;
