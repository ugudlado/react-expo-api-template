import { z } from "zod";

export const jsonSchema = (
  schema: z.ZodType,
  io: "input" | "output" = "output"
) => z.toJSONSchema(schema, { target: "draft-07", io });
