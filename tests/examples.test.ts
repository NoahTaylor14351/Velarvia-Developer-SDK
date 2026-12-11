import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateBundle } from "../src";

const root = join(import.meta.dirname, "..", "examples");

describe("examples", () => {
  for (const name of readdirSync(root)) {
    it(`${name} is a valid bundle`, () => {
      const result = validateBundle(JSON.parse(readFileSync(join(root, name, "velarvia-app.json"), "utf8")));
      expect(result.ok, "error" in result ? result.error : "").toBe(true);
    });
  }
  it("refuses a bundle with the wrong format", () => {
    expect(validateBundle({ format: "something-else" }).ok).toBe(false);
  });
});
