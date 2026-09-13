import { beforeEach, describe, expect, it } from "vitest";

import { buildApp } from "../src/app.js";
import { makeDeps } from "../src/deps.js";
import { createPGliteDatabase } from "./pglite.js";
import { migrateToLatest } from "../src/db/migrate.js";
import { seed, SEED_PASSWORD, SEED_USERS } from "../src/db/seeds/index.js";

const config = {
  databaseUrl: "postgres://unused/starter_test",
  port: 3001,
  webOrigin: "http://localhost:5173",
  mobileOrigin: "starter://mobile",
  sessionSecret: "test-secret-that-is-longer-than-thirty-two-characters",
  cookieSecure: false
};

describe("announcement HTTP routes", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeEach(async () => {
    const db = createPGliteDatabase();
    await migrateToLatest(db);
    await seed(db);
    app = await buildApp({ deps: makeDeps(db, { config }) });
  });

  it("authenticates mobile callers and enforces admin publication", async () => {
    const userLogin = await app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { "x-client-platform": "mobile" },
      payload: { email: SEED_USERS.user.email, password: SEED_PASSWORD }
    });
    const userTokens = userLogin.json();
    const list = await app.inject({
      method: "GET",
      url: "/announcements",
      headers: { authorization: `Bearer ${userTokens.accessToken}` }
    });
    expect(list.statusCode).toBe(200);
    expect(list.json().announcements).toHaveLength(1);

    const forbidden = await app.inject({
      method: "POST",
      url: "/announcements",
      headers: { authorization: `Bearer ${userTokens.accessToken}` },
      payload: { title: "No", body: "No." }
    });
    expect(forbidden.statusCode).toBe(403);

    const adminLogin = await app.inject({
      method: "POST",
      url: "/auth/login",
      headers: { "x-client-platform": "mobile" },
      payload: { email: SEED_USERS.admin.email, password: SEED_PASSWORD }
    });
    const adminTokens = adminLogin.json();
    const published = await app.inject({
      method: "POST",
      url: "/announcements",
      headers: { authorization: `Bearer ${adminTokens.accessToken}` },
      payload: { title: "Admin", body: "Published." }
    });
    expect(published.statusCode).toBe(201);
    await app.close();
  });

  it("registers web users into a signed cookie session and mobile users into token sessions", async () => {
    const missingOrigin = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "new-web@starter.local", password: "password" }
    });
    expect(missingOrigin.statusCode).toBe(403);

    const webRegistration = await app.inject({
      method: "POST",
      url: "/auth/register",
      headers: { origin: config.webOrigin },
      payload: { email: "new-web@starter.local", password: "password" }
    });
    expect(webRegistration.statusCode).toBe(201);
    const cookie = String(webRegistration.headers["set-cookie"]).split(";")[0];
    const webMe = await app.inject({
      method: "GET",
      url: "/auth/me",
      headers: { cookie }
    });
    expect(webMe.statusCode).toBe(200);

    const mobileRegistration = await app.inject({
      method: "POST",
      url: "/auth/register",
      headers: { "x-client-platform": "mobile" },
      payload: { email: "new-mobile@starter.local", password: "password" }
    });
    expect(mobileRegistration.statusCode).toBe(201);
    expect(mobileRegistration.json().accessToken).toEqual(expect.any(String));
    await app.close();
  });

  it("rejects insecure cookies for a non-local web origin", async () => {
    await app.close();
    await expect(
      buildApp({
        deps: {
          config: { ...config, webOrigin: "https://example.com" }
        } as never
      })
    ).rejects.toThrow("COOKIE_SECURE=false");
  });
});
