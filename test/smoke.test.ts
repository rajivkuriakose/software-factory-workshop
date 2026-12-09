import { expect, test } from "vitest";
import { run } from "../src/cli.js";

test("cli exposes run", () => {
  expect(typeof run).toBe("function");
});
