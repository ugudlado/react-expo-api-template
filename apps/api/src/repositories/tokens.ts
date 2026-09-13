import type { Kysely } from "kysely";

import { toIsoString, type Database } from "../db/types.js";

export type TokenKind = "web_session" | "mobile_access" | "mobile_refresh";

type TokenRecord = {
  id: string;
  userId: string;
  kind: TokenKind;
  familyId: string | null;
  expiresAt: Date | string;
  usedAt: Date | string | null;
  revokedAt: Date | string | null;
};

const active = (
  record: Pick<TokenRecord, "expiresAt" | "usedAt" | "revokedAt">,
  now: string
) => !record.usedAt && !record.revokedAt && toIsoString(record.expiresAt) > now;

export const makeTokenRepository = (db: Kysely<Database>) => ({
  create: (input: TokenRecord & { secretHash: string; createdAt: string }) =>
    db
      .insertInto("auth_tokens")
      .values({
        id: input.id,
        user_id: input.userId,
        kind: input.kind,
        secret_hash: input.secretHash,
        family_id: input.familyId,
        expires_at: input.expiresAt,
        used_at: input.usedAt,
        revoked_at: input.revokedAt,
        created_at: input.createdAt
      })
      .execute(),
  findActiveUser: async (
    secretHash: string,
    kinds: TokenKind[],
    now: string
  ) => {
    const row = await db
      .selectFrom("auth_tokens")
      .innerJoin("users", "users.id", "auth_tokens.user_id")
      .select([
        "auth_tokens.id as tokenId",
        "auth_tokens.kind",
        "auth_tokens.family_id as familyId",
        "auth_tokens.expires_at as expiresAt",
        "auth_tokens.used_at as usedAt",
        "auth_tokens.revoked_at as revokedAt",
        "users.id",
        "users.email",
        "users.role",
        "users.created_at as createdAt"
      ])
      .where("auth_tokens.secret_hash", "=", secretHash)
      .where("auth_tokens.kind", "in", kinds)
      .executeTakeFirst();
    if (!row || !active(row, now)) return undefined;
    return {
      ...row,
      expiresAt: toIsoString(row.expiresAt),
      usedAt: row.usedAt && toIsoString(row.usedAt),
      revokedAt: row.revokedAt && toIsoString(row.revokedAt),
      createdAt: toIsoString(row.createdAt)
    };
  },
  revoke: (id: string, revokedAt: string) =>
    db
      .updateTable("auth_tokens")
      .set({ revoked_at: revokedAt })
      .where("id", "=", id)
      .execute(),
  revokeFamily: (familyId: string, revokedAt: string) =>
    db
      .updateTable("auth_tokens")
      .set({ revoked_at: revokedAt })
      .where("family_id", "=", familyId)
      .execute(),
  rotateRefresh: async (input: {
    refreshHash: string;
    now: string;
    access: Omit<
      TokenRecord,
      "userId" | "familyId" | "usedAt" | "revokedAt"
    > & {
      secretHash: string;
      createdAt: string;
    };
    refresh: Omit<
      TokenRecord,
      "userId" | "familyId" | "usedAt" | "revokedAt"
    > & {
      secretHash: string;
      createdAt: string;
    };
  }) =>
    db.transaction().execute(async (trx) => {
      const current = await trx
        .selectFrom("auth_tokens")
        .select([
          "id",
          "user_id as userId",
          "kind",
          "family_id as familyId",
          "expires_at as expiresAt",
          "used_at as usedAt",
          "revoked_at as revokedAt"
        ])
        .where("secret_hash", "=", input.refreshHash)
        .executeTakeFirst();

      if (
        !current ||
        current.kind !== "mobile_refresh" ||
        !active(current, input.now)
      ) {
        if (current?.familyId) {
          await trx
            .updateTable("auth_tokens")
            .set({ revoked_at: input.now })
            .where("family_id", "=", current.familyId)
            .execute();
        }
        return undefined;
      }

      const consumed = await trx
        .updateTable("auth_tokens")
        .set({ used_at: input.now })
        .where("id", "=", current.id)
        .where("used_at", "is", null)
        .where("revoked_at", "is", null)
        .returning("id")
        .executeTakeFirst();
      if (!consumed) {
        await trx
          .updateTable("auth_tokens")
          .set({ revoked_at: input.now })
          .where("family_id", "=", current.familyId!)
          .execute();
        return undefined;
      }

      await trx
        .insertInto("auth_tokens")
        .values([
          toRow({
            ...input.access,
            userId: current.userId,
            familyId: current.familyId,
            usedAt: null,
            revokedAt: null
          }),
          toRow({
            ...input.refresh,
            userId: current.userId,
            familyId: current.familyId,
            usedAt: null,
            revokedAt: null
          })
        ])
        .execute();
      return current.userId;
    })
});

const toRow = (
  input: TokenRecord & { secretHash: string; createdAt: string }
) => ({
  id: input.id,
  user_id: input.userId,
  kind: input.kind,
  secret_hash: input.secretHash,
  family_id: input.familyId,
  expires_at: input.expiresAt,
  used_at: input.usedAt,
  revoked_at: input.revokedAt,
  created_at: input.createdAt
});

export type TokenRepository = ReturnType<typeof makeTokenRepository>;
