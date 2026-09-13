import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import Fastify from "fastify";

import type { Deps } from "./deps.js";
import { AppError } from "./errors.js";
import { registerAnnouncementRoutes } from "./routes/announcements.js";
import { registerAuthRoutes } from "./routes/auth.js";

export const buildApp = async ({ deps }: { deps: Deps }) => {
  if (
    !deps.config.cookieSecure &&
    !["localhost", "127.0.0.1"].includes(
      new URL(deps.config.webOrigin).hostname
    )
  ) {
    throw new Error(
      "COOKIE_SECURE=false is only allowed with a localhost WEB_ORIGIN"
    );
  }
  const app = Fastify({
    logger: process.env.NODE_ENV === "test" ? false : true
  });
  await app.register(cookie, { secret: deps.config.sessionSecret });
  await app.register(cors, {
    origin: [deps.config.webOrigin, deps.config.mobileOrigin],
    credentials: true
  });
  if (process.env.NODE_ENV === "development") {
    const { registerDocs } = await import("./docs.js");
    await registerDocs(app);
  }

  app.setErrorHandler((error, _request, reply) => {
    const status = (error as { statusCode?: number }).statusCode;
    const statusCode =
      error instanceof AppError
        ? error.statusCode
        : status && status < 500
          ? status
          : 500;
    const code =
      error instanceof AppError
        ? error.code
        : statusCode === 500
          ? "INTERNAL_ERROR"
          : "BAD_REQUEST";
    reply.code(statusCode).send({
      error: {
        code,
        message: error instanceof AppError ? error.message : "Request failed"
      }
    });
  });
  registerAuthRoutes(app, deps);
  registerAnnouncementRoutes(app, deps);
  return app;
};
