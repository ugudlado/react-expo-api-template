import { relative } from "node:path";
import { cwd } from "node:process";

const workspacePath = (file) => relative(cwd(), file).replaceAll("\\", "/");
const quote = (value) => `'${value.replaceAll("'", "'\"'\"'")}'`;

const sourceFiles = (files) => {
  const nonMobile = files.filter(
    (file) => !workspacePath(file).startsWith("apps/mobile/")
  );
  if (!nonMobile.length) return [];
  const paths = nonMobile.map(quote).join(" ");
  return [
    `eslint --fix --max-warnings=0 ${paths}`,
    `node scripts/lint-staged-tests.mjs ${paths}`
  ];
};

const mobileFiles = (files) => {
  const paths = files
    .map((file) => workspacePath(file).replace("apps/mobile/", ""))
    .map(quote)
    .join(" ");
  return [
    `pnpm --filter @starter/mobile exec eslint --fix --max-warnings=0 ${paths}`,
    `node scripts/lint-staged-tests.mjs ${files.map(quote).join(" ")}`
  ];
};

export default {
  "*.{js,cjs,mjs,ts,cts,mts,tsx,jsx,json,yml,yaml,md,css}": "prettier --write",
  "*.{js,cjs,mjs,ts,cts,mts,tsx,jsx}": sourceFiles,
  "apps/mobile/**/*.{js,cjs,mjs,ts,cts,mts,tsx,jsx}": mobileFiles
};
