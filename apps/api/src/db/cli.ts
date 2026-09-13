import { readConfig } from "../config.js";
import { createPostgresDatabase } from "./database.js";
import { migrateToLatest } from "./migrate.js";
import { canResetDatabase } from "./safety.js";
import { seed } from "./seeds/index.js";

const command = process.argv[2];
const config = readConfig();
const db = createPostgresDatabase(config.databaseUrl);

try {
  if (command === "migrate") await migrateToLatest(db);
  else if (command === "seed") await seed(db);
  else if (command === "reset") {
    if (!canResetDatabase(config.databaseUrl))
      throw new Error(
        "db:reset only permits localhost starter or *_test databases"
      );
    await db.schema.dropTable("announcements").ifExists().execute();
    await db.schema.dropTable("auth_tokens").ifExists().execute();
    await db.schema.dropTable("users").ifExists().execute();
    await db.schema.dropTable("kysely_migration").ifExists().execute();
    await db.schema.dropTable("kysely_migration_lock").ifExists().execute();
    await migrateToLatest(db);
    await seed(db);
  } else throw new Error("Expected migrate, seed, or reset");
} finally {
  await db.destroy();
}
