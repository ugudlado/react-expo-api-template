import type { Kysely } from "kysely";

import { hashPassword } from "../../auth/local.js";
import type { Database } from "../types.js";

export const SEED_PASSWORD = "StarterPass123!";
export const SEED_USERS = {
  user: {
    id: "11111111-1111-4111-8111-111111111111",
    email: "user@starter.local",
    role: "user" as const
  },
  admin: {
    id: "22222222-2222-4222-8222-222222222222",
    email: "admin@starter.local",
    role: "admin" as const
  }
};
const seedTime = "2026-01-01T00:00:00.000Z";

export const seed = async (db: Kysely<Database>) => {
  const passwordHash = await hashPassword(
    SEED_PASSWORD,
    Buffer.from("starter-seed-salt")
  );
  for (const user of Object.values(SEED_USERS)) {
    await db
      .insertInto("users")
      .values({ ...user, password_hash: passwordHash, created_at: seedTime })
      .onConflict((conflict) => conflict.column("id").doNothing())
      .execute();
  }
  await db
    .insertInto("announcements")
    .values({
      id: "33333333-3333-4333-8333-333333333333",
      author_id: SEED_USERS.admin.id,
      title: "Welcome",
      body: "This seeded announcement is the starter reference slice.",
      published_at: seedTime
    })
    .onConflict((conflict) => conflict.column("id").doNothing())
    .execute();
};
