import { describe, expect, it } from "vitest";
import { createApiClient } from "../src/index.js";

const response = (body: unknown, status = 200) =>
  new Response(body === undefined ? undefined : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" }
  });

describe("createApiClient", () => {
  it("uses cookie sessions and parses web responses", async () => {
    const calls: Array<[RequestInfo | URL, RequestInit | undefined]> = [];
    const client = createApiClient({
      baseUrl: "https://api.example/",
      fetch: async (input, init) => {
        calls.push([input, init]);
        return response({
          user: {
            id: "00000000-0000-4000-8000-000000000001",
            email: "user@example.com",
            role: "user",
            createdAt: "2026-01-01T00:00:00.000Z"
          }
        });
      }
    });

    await expect(client.me()).resolves.toMatchObject({
      user: { email: "user@example.com" }
    });
    expect(calls[0][0]).toBe("https://api.example/auth/me");
    expect(calls[0][1]).toMatchObject({
      method: "GET",
      credentials: "include"
    });
  });

  it("adds mobile credentials and converts API failures", async () => {
    let headers: Headers | undefined;
    const client = createApiClient({
      baseUrl: "https://api.example",
      clientPlatform: "mobile",
      getAccessToken: async () => "access-token",
      fetch: async (_input, init) => {
        headers = new Headers(init?.headers);
        return response(
          { error: { code: "forbidden", message: "No access" } },
          403
        );
      }
    });

    await expect(client.listAnnouncements()).rejects.toMatchObject({
      status: 403,
      code: "forbidden",
      message: "No access"
    });
    expect(headers?.get("authorization")).toBe("Bearer access-token");
    expect(headers?.get("x-client-platform")).toBe("mobile");
  });

  it("parses the token response when mobile registration succeeds", async () => {
    const client = createApiClient({
      baseUrl: "https://api.example",
      clientPlatform: "mobile",
      fetch: async () =>
        response({
          accessToken: "access-token",
          refreshToken: "refresh-token",
          user: {
            id: "00000000-0000-4000-8000-000000000001",
            email: "user@example.com",
            role: "user",
            createdAt: "2026-01-01T00:00:00.000Z"
          }
        })
    });

    await expect(
      client.register({ email: "user@example.com", password: "password123" })
    ).resolves.toMatchObject({
      accessToken: "access-token",
      refreshToken: "refresh-token"
    });
  });
});
