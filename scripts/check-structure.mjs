import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  readlinkSync
} from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const foundationOnly = process.argv.includes("--foundation");
const requiredRootFiles = [
  ".env.example",
  ".gitignore",
  ".node-version",
  "AGENTS.md",
  "PRODUCT.md",
  "README.md",
  "compose.yaml",
  "eslint.config.mjs",
  "knip.json",
  "lint-staged.config.mjs",
  "package.json",
  "pnpm-workspace.yaml",
  "prettier.config.mjs",
  "scripts/check-structure.mjs",
  "tsconfig.base.json",
  "turbo.json"
];
const requiredWorkspaces = [
  "apps/api",
  "apps/web",
  "apps/mobile",
  "apps/mcp",
  "packages/contracts",
  "packages/api-client"
];
const staleNames = /\b(?:todo|awilix|drizzle|nx)\b/i;
const sourceExtensions = new Set([
  ".js",
  ".cjs",
  ".mjs",
  ".ts",
  ".cts",
  ".mts",
  ".tsx",
  ".jsx",
  ".json",
  ".yaml",
  ".yml"
]);
const failures = [];

for (const file of requiredRootFiles) {
  if (!existsSync(join(root, file)))
    failures.push(`missing required file: ${file}`);
}

if (existsSync(join(root, ".mcp.json")))
  failures.push("stale .mcp.json exists");

const claude = join(root, "CLAUDE.md");
const agents = join(root, "AGENTS.md");
if (!existsSync(claude)) {
  failures.push("missing CLAUDE.md");
} else if (lstatSync(claude).isSymbolicLink()) {
  if (readlinkSync(claude) !== "AGENTS.md")
    failures.push("CLAUDE.md must link to AGENTS.md");
} else if (
  readFileSync(claude, "utf8").trim() !== "@AGENTS.md" &&
  (!existsSync(agents) ||
    readFileSync(claude).compare(readFileSync(agents)) !== 0)
) {
  failures.push("CLAUDE.md must be @AGENTS.md, or a link or copy of AGENTS.md");
}

if (!foundationOnly) {
  for (const workspace of requiredWorkspaces) {
    if (!existsSync(join(root, workspace, "package.json")))
      failures.push(`missing workspace: ${workspace}`);
  }

  for (const oldPath of [
    "apps/server",
    "apps/ui",
    "packages/schema",
    "packages/components",
    "nx.json"
  ]) {
    if (existsSync(join(root, oldPath)))
      failures.push(`stale path exists: ${oldPath}`);
  }

  const scan = (directory) => {
    if (!existsSync(directory)) return;
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) scan(file);
      else if (
        sourceExtensions.has(entry.name.slice(entry.name.lastIndexOf(".")))
      ) {
        if (staleNames.test(readFileSync(file, "utf8")))
          failures.push(`stale old-stack name in ${relative(root, file)}`);
      }
    }
  };
  scan(join(root, "apps"));
  scan(join(root, "packages"));
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(
  foundationOnly ? "foundation structure OK" : "workspace structure OK"
);
