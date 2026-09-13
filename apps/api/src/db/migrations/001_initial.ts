import { Kysely, sql } from "kysely";

import type { Database } from "../types.js";

export const up = async (db: Kysely<Database>) => {
  await db.schema
    .createTable("users")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("email", "varchar(320)", (column) => column.notNull().unique())
    .addColumn("password_hash", "text", (column) => column.notNull())
    .addColumn("role", "varchar(16)", (column) =>
      column.notNull().check(sql`role in ('user', 'admin')`)
    )
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .execute();

  await db.schema
    .createTable("auth_tokens")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("user_id", "uuid", (column) =>
      column.notNull().references("users.id").onDelete("cascade")
    )
    .addColumn("kind", "varchar(24)", (column) =>
      column
        .notNull()
        .check(sql`kind in ('web_session', 'mobile_access', 'mobile_refresh')`)
    )
    .addColumn("secret_hash", "varchar(64)", (column) =>
      column.notNull().unique()
    )
    .addColumn("family_id", "uuid")
    .addColumn("expires_at", "timestamptz", (column) => column.notNull())
    .addColumn("used_at", "timestamptz")
    .addColumn("revoked_at", "timestamptz")
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addCheckConstraint(
      "refresh_family",
      sql`kind <> 'mobile_refresh' or family_id is not null`
    )
    .execute();

  await db.schema
    .createTable("announcements")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("author_id", "uuid", (column) =>
      column.notNull().references("users.id").onDelete("restrict")
    )
    .addColumn("title", "varchar(200)", (column) => column.notNull())
    .addColumn("body", "text", (column) => column.notNull())
    .addColumn("published_at", "timestamptz", (column) => column.notNull())
    .execute();

  await db.schema
    .createIndex("auth_tokens_user_id_idx")
    .on("auth_tokens")
    .column("user_id")
    .execute();
  await db.schema
    .createIndex("auth_tokens_family_id_idx")
    .on("auth_tokens")
    .column("family_id")
    .execute();
  await db.schema
    .createIndex("announcements_published_at_idx")
    .on("announcements")
    .column("published_at")
    .execute();
};

export const down = async (db: Kysely<Database>) => {
  await db.schema.dropTable("announcements").ifExists().execute();
  await db.schema.dropTable("auth_tokens").ifExists().execute();
  await db.schema.dropTable("users").ifExists().execute();
};
