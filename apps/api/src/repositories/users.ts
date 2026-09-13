import type { Kysely } from "kysely";

import { toIsoString, type Database } from "../db/types.js";

const publicUser = (user: {
  id: string;
  email: string;
  role: "user" | "admin";
  createdAt: Date | string;
}) => ({
  ...user,
  createdAt: toIsoString(user.createdAt)
});

export const makeUserRepository = (db: Kysely<Database>) => ({
  findByEmail: async (email: string) => {
    const user = await db
      .selectFrom("users")
      .selectAll()
      .where("email", "=", email.toLowerCase())
      .executeTakeFirst();
    return user && { ...user, created_at: toIsoString(user.created_at) };
  },
  findPublicById: async (id: string) => {
    const user = await db
      .selectFrom("users")
      .select(["id", "email", "role", "created_at as createdAt"])
      .where("id", "=", id)
      .executeTakeFirst();
    return user && publicUser(user);
  },
  create: (input: {
    id: string;
    email: string;
    passwordHash: string;
    role: "user" | "admin";
    createdAt: string;
  }) =>
    db
      .insertInto("users")
      .values({
        id: input.id,
        email: input.email.toLowerCase(),
        password_hash: input.passwordHash,
        role: input.role,
        created_at: input.createdAt
      })
      .returning(["id", "email", "role", "created_at as createdAt"])
      .executeTakeFirstOrThrow()
      .then(publicUser)
});

export type UserRepository = ReturnType<typeof makeUserRepository>;
