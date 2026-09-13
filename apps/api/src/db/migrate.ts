import type { Kysely } from "kysely";
import { FileMigrationProvider, Migrator } from "kysely/migration";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Database } from "./types.js";

const migrationFolder = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "migrations"
);

export const migrateToLatest = async (db: Kysely<Database>) => {
  const migrator = new Migrator({
    db,
    provider: new FileMigrationProvider({ fs, path, migrationFolder })
  });
  const { error } = await migrator.migrateToLatest();
  if (error) throw error;
};
