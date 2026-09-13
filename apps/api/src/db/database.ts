import { Kysely, PostgresDialect } from "kysely";
import pg from "pg";

import type { Database } from "./types.js";

export const createPostgresDatabase = (connectionString: string) =>
  new Kysely<Database>({
    dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString }) })
  });
