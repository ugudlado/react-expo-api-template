import type { Kysely } from "kysely";

import {
  createId,
  createToken,
  hashPassword,
  hashToken,
  verifyPassword
} from "./auth/local.js";
import { readConfig, type Config } from "./config.js";
import type { Database } from "./db/types.js";
import {
  makeAnnouncementRepository,
  type AnnouncementRepository
} from "./repositories/announcements.js";
import {
  makeTokenRepository,
  type TokenRepository
} from "./repositories/tokens.js";
import {
  makeUserRepository,
  type UserRepository
} from "./repositories/users.js";

export type Deps = {
  users: UserRepository;
  tokens: TokenRepository;
  announcements: AnnouncementRepository;
  config: Config;
  clock: () => Date;
  createId: () => string;
  createToken: () => string;
  hashToken: (token: string) => string;
  hashPassword: (password: string) => Promise<string>;
  verifyPassword: (hash: string, password: string) => Promise<boolean>;
};

export const makeDeps = (
  db: Kysely<Database>,
  overrides: Partial<Deps> = {}
): Deps => {
  const config = overrides.config ?? readConfig();
  return {
    users: makeUserRepository(db),
    tokens: makeTokenRepository(db),
    announcements: makeAnnouncementRepository(db),
    config,
    clock: () => new Date(),
    createId,
    createToken,
    hashToken,
    hashPassword,
    verifyPassword,
    ...overrides
  };
};
