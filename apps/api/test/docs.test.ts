import { expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { makeDeps } from "../src/deps.js";
import { migrateToLatest } from "../src/db/migrate.js";
import { createPGliteDatabase } from "./pglite.js";

it("serves Scalar and the generated OpenAPI document only in development", async () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "development";
  const db = createPGliteDatabase();
  try {
    await migrateToLatest(db);
    const app = await buildApp({
      deps: makeDeps(db, {
        config: {
          databaseUrl: "postgres://unused/starter_test",
          port: 3001,
          webOrigin: "http://localhost:5173",
          mobileOrigin: "starter://mobile",
          sessionSecret:
            "docs-test-secret-that-is-longer-than-thirty-two-characters",
          cookieSecure: false
        }
      })
    });
    const docs = await app.inject({ method: "GET", url: "/docs" });
    expect(docs.statusCode).toBe(301);
    expect(docs.headers.location).toBe("/docs/");
    expect(
      (await app.inject({ method: "GET", url: "/docs/" })).statusCode
    ).toBe(200);
    const spec = await app.inject({ method: "GET", url: "/docs/openapi.json" });
    expect(spec.statusCode).toBe(200);
    expect(spec.json().paths).toHaveProperty("/announcements");
    expect(spec.json().paths["/auth/logout"].post.responses).toHaveProperty(
      "204"
    );
    await app.close();
  } finally {
    await db.destroy();
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
});
