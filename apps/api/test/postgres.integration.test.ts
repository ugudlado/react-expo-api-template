import { describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { makeDeps } from "../src/deps.js";
import { createPostgresDatabase } from "../src/db/database.js";
import { migrateToLatest } from "../src/db/migrate.js";
import { seed, SEED_PASSWORD, SEED_USERS } from "../src/db/seeds/index.js";

const databaseUrl = process.env.DATABASE_URL;
const safeDatabase =
  databaseUrl &&
  (() => {
    const url = new URL(databaseUrl);
    const name = url.pathname.slice(1);
    return (
      ["localhost", "127.0.0.1"].includes(url.hostname) &&
      (name === "starter" || name.endsWith("_test"))
    );
  })();
const integration = safeDatabase ? describe : describe.skip;

integration("Postgres auth rotation", () => {
  it("migrates, seeds, and rejects refresh token reuse", async () => {
    const db = createPostgresDatabase(databaseUrl!);
    await migrateToLatest(db);
    await seed(db);
    const app = await buildApp({
      deps: makeDeps(db, {
        config: {
          databaseUrl: databaseUrl!,
          port: 3001,
          webOrigin: "http://localhost:5173",
          mobileOrigin: "starter://mobile",
          sessionSecret:
            "integration-secret-that-is-longer-than-thirty-two-characters",
          cookieSecure: false
        }
      })
    });
    const login = await app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { "x-client-platform": "mobile" },
      payload: { email: SEED_USERS.user.email, password: SEED_PASSWORD }
    });
    const refreshToken = login.json().refreshToken;
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/auth/refresh",
          payload: { refreshToken }
        })
      ).statusCode
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/auth/refresh",
          payload: { refreshToken }
        })
      ).statusCode
    ).toBe(401);
    await app.close();
    await db.destroy();
  });
});
