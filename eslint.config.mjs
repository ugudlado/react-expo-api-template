import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/.expo/**",
      "**/playwright-report/**",
      "**/test-results/**",
      ".worktrees/**",
      ".tmp/**"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error"
    }
  },
  {
    files: ["**/*.{tsx,jsx}"],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true }
      }
    }
  },
  {
    files: ["apps/{web,mobile,mcp}/**/*.{ts,tsx,mts,cts}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@starter/api",
                "@starter/api/**",
                "../api/**",
                "../../api/**",
                "../../../api/**"
              ],
              message:
                "Use @starter/api-client; clients cannot import API internals."
            }
          ]
        }
      ]
    }
  },
  {
    files: ["apps/api/src/services/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "kysely",
                "kysely/**",
                "../db/**",
                "../../db/**",
                "../../../db/**"
              ],
              message:
                "Services use dependencies; only repositories and DB setup import Kysely or DB modules."
            }
          ]
        }
      ]
    }
  },
  {
    files: ["scripts/**/*.mjs"],
    languageOptions: {
      globals: {
        console: "readonly",
        fetch: "readonly",
        process: "readonly",
        setTimeout: "readonly"
      }
    }
  }
);
