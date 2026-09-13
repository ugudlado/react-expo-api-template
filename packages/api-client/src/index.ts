import {
  ErrorResponseSchema,
  ListAnnouncementsResponseSchema,
  LoginInputSchema,
  MeResponseSchema,
  PublishAnnouncementInputSchema,
  PublishAnnouncementResponseSchema,
  RefreshInputSchema,
  RegisterInputSchema,
  TokenResponseSchema
} from "@starter/contracts";
import { z } from "zod";

export type ApiClientOptions = {
  baseUrl: string;
  fetch?: typeof globalThis.fetch;
  getAccessToken?: () => string | undefined | Promise<string | undefined>;
  clientPlatform?: "web" | "mobile";
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const SessionResponseSchema = z.union([MeResponseSchema, TokenResponseSchema]);

const joinUrl = (baseUrl: string, path: string) =>
  `${baseUrl.replace(/\/$/, "")}${path}`;

export const createApiClient = ({
  baseUrl,
  fetch: fetchImpl = globalThis.fetch,
  getAccessToken,
  clientPlatform = "web"
}: ApiClientOptions) => {
  const request = async <T>(
    path: string,
    init: RequestInit,
    schema: z.ZodType<T>
  ): Promise<T> => {
    const headers = new Headers(init.headers);
    headers.set("accept", "application/json");
    if (init.body) headers.set("content-type", "application/json");
    if (clientPlatform === "mobile") {
      headers.set("x-client-platform", "mobile");
      const accessToken = await getAccessToken?.();
      if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
    }

    const response = await fetchImpl(joinUrl(baseUrl, path), {
      ...init,
      headers,
      credentials: clientPlatform === "web" ? "include" : "omit"
    });
    const payload: unknown =
      response.status === 204 ? undefined : await response.json();
    if (!response.ok) {
      const issue = ErrorResponseSchema.safeParse(payload);
      throw new ApiError(
        response.status,
        issue.success ? issue.data.error.code : "request_failed",
        issue.success
          ? issue.data.error.message
          : response.statusText || "Request failed"
      );
    }
    return schema.parse(payload);
  };

  return {
    register: (input: z.input<typeof RegisterInputSchema>) =>
      request(
        "/auth/register",
        {
          method: "POST",
          body: JSON.stringify(RegisterInputSchema.parse(input))
        },
        SessionResponseSchema
      ),
    login: (input: z.input<typeof LoginInputSchema>) =>
      request(
        "/auth/login",
        { method: "POST", body: JSON.stringify(LoginInputSchema.parse(input)) },
        SessionResponseSchema
      ),
    logout: async () => {
      await request("/auth/logout", { method: "POST" }, z.undefined());
    },
    me: () => request("/auth/me", { method: "GET" }, MeResponseSchema),
    refresh: (input: z.input<typeof RefreshInputSchema>) =>
      request(
        "/auth/refresh",
        {
          method: "POST",
          body: JSON.stringify(RefreshInputSchema.parse(input))
        },
        TokenResponseSchema
      ),
    listAnnouncements: () =>
      request(
        "/announcements",
        { method: "GET" },
        ListAnnouncementsResponseSchema
      ),
    publishAnnouncement: (
      input: z.input<typeof PublishAnnouncementInputSchema>
    ) =>
      request(
        "/announcements",
        {
          method: "POST",
          body: JSON.stringify(PublishAnnouncementInputSchema.parse(input))
        },
        PublishAnnouncementResponseSchema
      )
  };
};

export type ApiClient = ReturnType<typeof createApiClient>;
