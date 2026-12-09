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
    expect(todo("list").out).toEqual(["1. [ ] milk", "1 open, 0 done"]);
  });

  test("ids continue from the highest existing id", () => {
    todo("add", "milk");
    expect(todo("add", "eggs").out).toEqual(["Added 2"]);
  });

  test("list with no todos says so", () => {
    expect(todo("list")).toEqual({ code: 0, out: ["No todos"], err: [] });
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
    expect(todo("list").out).toEqual(["0 open, 1 done"]);
    expect(todo("list", "--all").out).toEqual(["1. [x] milk", "0 open, 1 done"]);
  });

  test("list hides done todos unless --all, and summarises both", () => {
    todo("add", "milk");
    todo("add", "eggs");
    todo("done", "1");
    expect(todo("list").out).toEqual(["2. [ ] eggs", "1 open, 1 done"]);
    expect(todo("list", "--all").out).toEqual(["1. [x] milk", "2. [ ] eggs", "1 open, 1 done"]);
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
