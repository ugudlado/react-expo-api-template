import swagger from "@fastify/swagger";
import apiReference from "@scalar/fastify-api-reference";
import type { FastifyInstance } from "fastify";

export const registerDocs = async (app: FastifyInstance) => {
  await app.register(swagger, {
    openapi: {
      openapi: "3.0.0",
      info: {
        title: "Starter API",
        version: "0.0.0",
        description: "Announcements starter API"
      },
      components: {
        securitySchemes: {
          sessionCookie: { type: "apiKey", in: "cookie", name: "session" },
          bearerAuth: { type: "http", scheme: "bearer" }
        }
      }
    }
  });
  app.get("/docs/openapi.json", async () => app.swagger());
  await app.register(apiReference, {
    routePrefix: "/docs",
    configuration: { url: "/docs/openapi.json" }
  });
};
