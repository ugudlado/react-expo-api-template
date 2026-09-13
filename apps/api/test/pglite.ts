import { PGlite } from "@electric-sql/pglite";
import { Kysely, PGliteDialect } from "kysely";

import type { Database } from "../src/db/types.js";

export const createPGliteDatabase = () =>
  new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: new PGlite() })
  });
