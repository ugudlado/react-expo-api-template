import { describe, expect, it } from "vitest";

import { canResetDatabase } from "../../src/db/safety.js";

describe("canResetDatabase", () => {
  it("permits only local starter and test databases", () => {
    expect(canResetDatabase("postgres://localhost/starter")).toBe(true);
    expect(canResetDatabase("postgres://127.0.0.1/my_feature_test")).toBe(true);
  });

  it("refuses remote and non-test database names", () => {
    expect(canResetDatabase("postgres://db.example.com/starter")).toBe(false);
    expect(canResetDatabase("postgres://localhost/production")).toBe(false);
  });
});
