import { makeDeps } from "./deps.js";
import { createPostgresDatabase } from "./db/database.js";
import { readConfig } from "./config.js";
import { buildApp } from "./app.js";

const config = readConfig();
const database = createPostgresDatabase(config.databaseUrl);
const app = await buildApp({ deps: makeDeps(database, { config }) });

const shutdown = async () => {
  await app.close();
  await database.destroy();
};
process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

await app.listen({ port: config.port, host: "0.0.0.0" });
