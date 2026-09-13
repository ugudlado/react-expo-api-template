import argon2 from "argon2";
import { createHash, randomBytes, randomUUID } from "node:crypto";

export const hashPassword = (password: string, salt?: Buffer) =>
  argon2.hash(password, { type: argon2.argon2id, ...(salt ? { salt } : {}) });
export const verifyPassword = (hash: string, password: string) =>
  argon2.verify(hash, password);
export const createId = () => randomUUID();
export const createToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("base64url");
