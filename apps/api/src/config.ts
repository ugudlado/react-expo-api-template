import { z } from "zod";

const environmentSchema = z.object({
  DATABASE_URL: z.url(),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  WEB_ORIGIN: z.url(),
  MOBILE_ORIGIN: z.url(),
  SESSION_SECRET: z.string().min(32),
  COOKIE_SECURE: z.enum(["true", "false"]).default("false")
});

export type Config = {
  databaseUrl: string;
  port: number;
  webOrigin: string;
  mobileOrigin: string;
  sessionSecret: string;
  cookieSecure: boolean;
};

export const readConfig = (
  environment: NodeJS.ProcessEnv = process.env
): Config => {
  const value = environmentSchema.parse(environment);
  return {
    databaseUrl: value.DATABASE_URL,
    port: value.API_PORT,
    webOrigin: value.WEB_ORIGIN,
    mobileOrigin: value.MOBILE_ORIGIN,
    sessionSecret: value.SESSION_SECRET,
    cookieSecure: value.COOKIE_SECURE === "true"
  };
};
