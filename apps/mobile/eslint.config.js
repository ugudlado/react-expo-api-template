import expoConfig from "eslint-config-expo/flat.js";

export default [
  { ignores: ["dist", "build", "coverage", "node_modules", ".expo"] },
  ...expoConfig,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    rules: {
      "import/no-unresolved": "off",
    },
  },
];
