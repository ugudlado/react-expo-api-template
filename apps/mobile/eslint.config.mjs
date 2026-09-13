import expoConfig from "eslint-config-expo/flat.js";

export default [
  ...expoConfig,
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@starter/api", "@starter/api/**", "../api/**"],
              message:
                "Use @starter/api-client; clients cannot import API internals."
            }
          ]
        }
      ]
    }
  }
];
