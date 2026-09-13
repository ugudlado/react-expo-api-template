import { spawnSync } from "node:child_process";
import { relative, resolve } from "node:path";

const packages = new Map([
  ["apps/api/", "@starter/api"],
  ["apps/web/", "@starter/web"],
  ["apps/mcp/", "@starter/mcp"],
  ["packages/contracts/", "@starter/contracts"],
  ["packages/api-client/", "@starter/api-client"]
]);
const mobile = [];
const grouped = new Map();

for (const stagedFile of process.argv.slice(2)) {
  const file = resolve(stagedFile);
  const workspacePath = relative(process.cwd(), file).replaceAll("\\", "/");
  if (workspacePath.startsWith("apps/mobile/")) {
    mobile.push(file);
    continue;
  }
  for (const [prefix, workspace] of packages) {
    if (workspacePath.startsWith(prefix)) {
      grouped.set(workspace, [...(grouped.get(workspace) ?? []), file]);
      break;
    }
  }
}

const run = (command, args) => {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

if (mobile.length)
  run("pnpm", [
    "--filter",
    "@starter/mobile",
    "test",
    "--findRelatedTests",
    "--passWithNoTests",
    ...mobile
  ]);
for (const [workspace, files] of grouped) {
  run("pnpm", [
    "--filter",
    workspace,
    "exec",
    "vitest",
    "related",
    "--run",
    ...files
  ]);
}
