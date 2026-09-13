import {
  ListAnnouncementsResponseSchema,
  ErrorResponseSchema,
  PublishAnnouncementInputSchema,
  PublishAnnouncementResponseSchema,
  type ListAnnouncementsResponse,
  type PublishAnnouncementInput,
  type PublishAnnouncementResponse
} from "@starter/contracts";
import type { FastifyInstance } from "fastify";

import type { Deps } from "../deps.js";
import {
  listAnnouncements,
  publishAnnouncement
} from "../services/announcements.js";
import { authenticateRequest, requireCookieOrigin } from "./auth.js";
import { jsonSchema } from "./schema.js";

export const registerAnnouncementRoutes = (
  app: FastifyInstance,
  deps: Deps
) => {
  app.get<{ Reply: ListAnnouncementsResponse }>(
    "/announcements",
    {
      schema: {
        security: [{ sessionCookie: [] }, { bearerAuth: [] }],
        response: {
          200: jsonSchema(ListAnnouncementsResponseSchema),
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request) => {
      await authenticateRequest(deps, request);
      return { announcements: await listAnnouncements(deps) };
    }
  );

  app.post<{
    Body: PublishAnnouncementInput;
    Reply: PublishAnnouncementResponse;
  }>(
    "/announcements",
    {
      schema: {
        security: [{ sessionCookie: [] }, { bearerAuth: [] }],
        body: jsonSchema(PublishAnnouncementInputSchema, "input"),
        response: {
          201: jsonSchema(PublishAnnouncementResponseSchema),
          default: jsonSchema(ErrorResponseSchema)
        }
      }
    },
    async (request, reply) => {
      const { actor, cookie } = await authenticateRequest(deps, request);
      requireCookieOrigin(deps, request, cookie);
      const announcement = await publishAnnouncement(deps, actor, request.body);
      return reply.code(201).send({ announcement });
    }
  );
};
