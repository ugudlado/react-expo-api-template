import { spawn } from "node:child_process";

const apiPort = process.env.API_PORT ?? "3000";
const apiBaseUrl = process.env.API_BASE_URL ?? `http://127.0.0.1:${apiPort}`;
const apiReadyUrl = `${apiBaseUrl.replace(/\/$/, "")}/announcements`;

const run = (command, args, options = {}) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", ...options });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`${command} exited with ${code}`))
    );
  });

const api = spawn("pnpm", ["--filter", "@starter/api", "dev"], {
  stdio: "inherit",
  env: {
    ...process.env,
    API_PORT: apiPort,
    API_BASE_URL: apiBaseUrl,
    WEB_ORIGIN: "http://127.0.0.1:5173"
  }
});
let apiFailure;
api.once("error", (error) => {
  apiFailure = error;
});
api.once("exit", (code, signal) => {
  apiFailure ??= new Error(
    `API exited before readiness (code ${code}, signal ${signal})`
  );
});

const stopApi = () => api.kill("SIGTERM");
process.once("SIGINT", stopApi);
process.once("SIGTERM", stopApi);

try {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (apiFailure) throw apiFailure;
    try {
      await fetch(apiReadyUrl);
      break;
    } catch {
      if (attempt === 59) throw new Error(`API did not start on ${apiBaseUrl}`);
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  await run("pnpm", ["test:e2e"]);
  await run("pnpm", ["test:visual"]);
} finally {
  stopApi();
}
