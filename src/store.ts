import { existsSync, readFileSync, writeFileSync } from "node:fs";

export type Priority = "high" | "low";
export type Todo = { id: number; title: string; done: boolean; priority?: Priority };

export function loadTodos(file: string): Todo[] {
  if (!existsSync(file)) return [];
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Todo[];
  } catch {
    throw new Error(`Cannot read todos from ${file}: not valid JSON`);
  }
}

export function saveTodos(file: string, todos: Todo[]): void {
  writeFileSync(file, JSON.stringify(todos, null, 2) + "\n");
}
