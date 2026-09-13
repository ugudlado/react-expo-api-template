import {
  LoginInputSchema,
  MeResponseSchema,
  RegisterInputSchema,
  RefreshInputSchema,
  TokenResponseSchema,
  ErrorResponseSchema,
  type LoginInput,
  type MeResponse,
  type RegisterInput,
  type RefreshInput,
  type TokenResponse
} from "@starter/contracts";
import type { FastifyInstance, FastifyRequest } from "fastify";

import type { Deps } from "../deps.js";
import { forbidden, unauthorized } from "../errors.js";
import {
  authenticate,
  issueCredentials,
  login,
  logout,
  refresh,
  register,
  type AuthenticatedUser
} from "../services/auth.js";
import { jsonSchema } from "./schema.js";

const cookieSettings = (deps: Deps) =>
  deps.config.cookieSecure
    ? {
        name: "__Host-session",
        options: {
          secure: true,
          httpOnly: true,
          sameSite: "lax" as const,
          path: "/"
        }
      }
    : {
        name: "session",
        options: {
          secure: false,
          httpOnly: true,
          sameSite: "lax" as const,
          path: "/"
        }
      };

const bearer = (request: FastifyRequest) => {
  const value = request.headers.authorization;
  return value?.startsWith("Bearer ")
    ? value.slice("Bearer ".length)
    : undefined;
};

export const authenticateRequest = async (
  deps: Deps,
  request: FastifyRequest
) => {
  const settings = cookieSettings(deps);
  const rawCookie = request.cookies[settings.name];
  if (rawCookie) {
    const unsigned = request.unsignCookie(rawCookie);
    if (!unsigned.valid) throw unauthorized();
    return {
      actor: await authenticate(deps, unsigned.value, ["web_session"]),
      cookie: true
    };
  }
  const token = bearer(request);
  if (!token) throw unauthorized();
  return {
    actor: await authenticate(deps, token, ["mobile_access"]),
    cookie: false
  };
};

export const requireCookieOrigin = (
  deps: Deps,
  request: FastifyRequest,
  cookie: boolean
) => {
  if (cookie && request.headers.origin !== deps.config.webOrigin)
    throw forbidden("Invalid Origin");
};

const requireWebOrigin = (deps: Deps, request: FastifyRequest) => {
  if (request.headers.origin !== deps.config.webOrigin)
    throw forbidden("Invalid Origin");
};

export const registerAuthRoutes = (app: FastifyInstance, deps: Deps) => {
  app.post<{ Body: RegisterInput; Reply: MeResponse | TokenResponse }>(
    "/auth/register",
    {
      schema: {
        body: jsonSchema(RegisterInputSchema, "input"),
        response: {
          201: {
            anyOf: [
              jsonSchema(MeResponseSchema),
              jsonSchema(TokenResponseSchema)
            ]
          },
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request, reply) => {
      const platform =
        request.headers["x-client-platform"] === "mobile" ? "mobile" : "web";
      if (platform === "web") requireWebOrigin(deps, request);
      const user = await register(deps, request.body);
      const result = await issueCredentials(deps, user, platform);
      if (result.tokens) return reply.code(201).send(result.tokens);
      const settings = cookieSettings(deps);
      reply.setCookie(settings.name, result.sessionToken!, {
        ...settings.options,
        signed: true
      });
      return reply.code(201).send({ user: result.user });
    }
  );

  app.post<{ Body: LoginInput; Reply: MeResponse | TokenResponse }>(
    "/auth/login",
    {
      schema: {
        body: jsonSchema(LoginInputSchema, "input"),
        response: {
          200: {
            anyOf: [
              jsonSchema(MeResponseSchema),
              jsonSchema(TokenResponseSchema)
            ]
          },
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request, reply) => {
      const platform =
        request.headers["x-client-platform"] === "mobile" ? "mobile" : "web";
      if (platform === "web") requireWebOrigin(deps, request);
      const result = await login(deps, request.body, platform);
      if (result.tokens) return reply.send(result.tokens);
      const settings = cookieSettings(deps);
      reply.setCookie(settings.name, result.sessionToken!, {
        ...settings.options,
        signed: true
      });
      return reply.send({ user: result.user });
    }
  );

  app.get<{ Reply: MeResponse }>(
    "/auth/me",
    {
      schema: {
        security: [{ sessionCookie: [] }, { bearerAuth: [] }],
        response: {
          200: jsonSchema(MeResponseSchema),
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request) => {
      const { actor } = await authenticateRequest(deps, request);
      return { user: publicActor(actor) };
    }
  );

  app.post(
    "/auth/logout",
    {
      schema: {
        security: [{ sessionCookie: [] }, { bearerAuth: [] }],
        response: {
          204: { type: "null" },
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request, reply) => {
      const { actor, cookie } = await authenticateRequest(deps, request);
      requireCookieOrigin(deps, request, cookie);
      await logout(deps, actor);
      if (cookie) {
        const settings = cookieSettings(deps);
        reply.clearCookie(settings.name, settings.options);
      }
      return reply.code(204).send();
    }
  );

  app.post<{ Body: RefreshInput; Reply: TokenResponse }>(
    "/auth/refresh",
    {
      schema: {
        body: jsonSchema(RefreshInputSchema, "input"),
        response: {
          200: jsonSchema(TokenResponseSchema),
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request) => refresh(deps, request.body.refreshToken)
  );
};

const publicActor = (actor: AuthenticatedUser) => ({
  id: actor.id,
  email: actor.email,
  role: actor.role,
  createdAt: actor.createdAt
});
