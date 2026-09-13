import { describe, expect, it } from "vitest";

import { createPGliteDatabase } from "../pglite.js";
import { migrateToLatest } from "../../src/db/migrate.js";
import { seed } from "../../src/db/seeds/index.js";

describe("PGlite migration and seed", () => {
  it("creates the reference slice and remains idempotent", async () => {
    const db = createPGliteDatabase();
    await migrateToLatest(db);
    await seed(db);
    await seed(db);
    expect(await db.selectFrom("users").selectAll().execute()).toHaveLength(2);
    expect(
      await db.selectFrom("announcements").selectAll().execute()
    ).toHaveLength(1);
    await db.destroy();
  });
});
