import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import { run } from "../src/cli.js";

let file: string;

beforeEach(() => {
  file = join(mkdtempSync(join(tmpdir(), "todo-")), "todos.json");
});

function todo(...argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = run(argv, {
    file,
    out: (s) => out.push(s),
    err: (s) => err.push(s),
  });
  return { code, out, err };
}

describe("add and list", () => {
  test("add prints the new id and list shows it open", () => {
    expect(todo("add", "milk")).toEqual({ code: 0, out: ["Added 1"], err: [] });
    expect(todo("list").out).toEqual(["1. [ ] milk"]);
  });

  test("ids continue from the highest existing id", () => {
    todo("add", "milk");
    expect(todo("add", "eggs").out).toEqual(["Added 2"]);
  });

  test("list with no store file prints nothing", () => {
    expect(todo("list")).toEqual({ code: 0, out: [], err: [] });
  });

  test.each(["", "   "])("add rejects blank title %j", (title) => {
    const result = todo("add", title);
    expect(result.code).toBe(1);
    expect(result.err.join("\n")).toContain("title");
    expect(existsSync(file)).toBe(false);
  });
});

describe("done", () => {
  test("marks a todo done", () => {
    todo("add", "milk");
    expect(todo("done", "1")).toEqual({ code: 0, out: ["Done 1"], err: [] });
    expect(todo("list").out).toEqual(["1. [x] milk"]);
  });

  test.each(["99", "abc"])("rejects unknown id %s and leaves the store alone", (id) => {
    todo("add", "milk");
    const before = readFileSync(file, "utf8");
    const result = todo("done", id);
    expect(result.code).toBe(1);
    expect(result.err.join("\n")).toContain(id);
    expect(readFileSync(file, "utf8")).toBe(before);
  });
});

describe("undo", () => {
  test("reopens a done todo", () => {
    todo("add", "milk");
    todo("done", "1");
    expect(todo("undo", "1")).toEqual({ code: 0, out: ["Reopened 1"], err: [] });
    expect(todo("list").out).toEqual(["1. [ ] milk"]);
  });

  test.each(["99", "abc"])("rejects unknown id %s and leaves the store alone", (id) => {
    todo("add", "milk");
    todo("done", "1");
    const before = readFileSync(file, "utf8");
    const result = todo("undo", id);
    expect(result.code).toBe(1);
    expect(result.err.join("\n")).toContain(id);
    expect(readFileSync(file, "utf8")).toBe(before);
  });
});

test("corrupt store fails naming the file and is not overwritten", () => {
  writeFileSync(file, "{not json");
  const result = todo("list");
  expect(result.code).toBe(1);
  expect(result.err.join("\n")).toContain(file);
  expect(readFileSync(file, "utf8")).toBe("{not json");
});

test("unknown command lists the valid ones", () => {
  const result = todo("foo");
  expect(result.code).toBe(1);
  expect(result.err.join("\n")).toContain("add, list, done");
});

describe("priority", () => {
  test("high priority is stored and listed with a ! after the checkbox", () => {
    expect(todo("add", "--priority", "high", "pay", "rent").code).toBe(0);
    expect(todo("list").out).toEqual(["1. [ ]! pay rent"]);
    expect(JSON.parse(readFileSync(file, "utf8"))[0].priority).toBe("high");
  });

  test("add without --priority stores low and lists unchanged", () => {
    todo("add", "milk");
    expect(JSON.parse(readFileSync(file, "utf8"))[0].priority).toBe("low");
    expect(todo("list").out).toEqual(["1. [ ] milk"]);
  });

  test("explicit low is stored", () => {
    todo("add", "--priority", "low", "milk");
    expect(JSON.parse(readFileSync(file, "utf8"))[0].priority).toBe("low");
    expect(todo("list").out).toEqual(["1. [ ] milk"]);
  });

  test("done high priority keeps the !", () => {
    todo("add", "--priority", "high", "rent");
    todo("done", "1");
    expect(todo("list").out).toEqual(["1. [x]! rent"]);
  });

  test.each(["urgent", ""])("invalid priority %j exits 1 and stores nothing", (p) => {
    const result = todo("add", "--priority", p, "rent");
    expect(result.code).toBe(1);
    expect(result.out).toEqual([]);
    expect(result.err).toEqual([expect.stringContaining("high, low")]);
    expect(existsSync(file)).toBe(false);
  });

  test("missing priority value exits 1 and stores nothing", () => {
    const result = todo("add", "--priority");
    expect(result.code).toBe(1);
    expect(result.err[0]).toContain("high, low");
    expect(existsSync(file)).toBe(false);
  });
});
