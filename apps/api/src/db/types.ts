import type { ColumnType } from "kysely";

type Timestamp = ColumnType<
  Date | string,
  Date | string | undefined,
  Date | string
>;

export const toIsoString = (value: Date | string) =>
  typeof value === "string" ? value : value.toISOString();

export type Database = {
  users: {
    id: string;
    email: string;
    password_hash: string;
    role: "user" | "admin";
    created_at: Timestamp;
  };
  auth_tokens: {
    id: string;
    user_id: string;
    kind: "web_session" | "mobile_access" | "mobile_refresh";
    secret_hash: string;
    family_id: string | null;
    expires_at: Timestamp;
    used_at: Timestamp | null;
    revoked_at: Timestamp | null;
    created_at: Timestamp;
  };
  announcements: {
    id: string;
    author_id: string;
    title: string;
    body: string;
    published_at: Timestamp;
  };
};
