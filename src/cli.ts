import { loadTodos, saveTodos, type Priority, type Todo } from "./store.js";

export type Io = {
  file: string;
  out: (s: string) => void;
  err: (s: string) => void;
};

const COMMANDS = "add, list, done, undo";

export function run(argv: string[], io: Io): number {
  const [command, ...args] = argv;
  try {
    switch (command) {
      case "add":
        return add(args, io);
      case "list":
        return list(io);
      case "done":
        return done(args[0] ?? "", io);
      case "undo":
        return undo(args[0] ?? "", io);
      default:
        io.err(`Unknown command "${command ?? ""}". Use one of: ${COMMANDS}`);
        return 1;
    }
  } catch (error) {
    io.err((error as Error).message);
    return 1;
  }
}

const PRIORITIES: Priority[] = ["high", "low"];

function add(args: string[], io: Io): number {
  let priority: Priority = "low";
  const words = [...args];
  if (words[0] === "--priority") {
    const value = words[1] ?? "";
    if (!PRIORITIES.includes(value as Priority)) {
      io.err(`Invalid priority "${value}". Use one of: ${PRIORITIES.join(", ")}`);
      return 1;
    }
    priority = value as Priority;
    words.splice(0, 2);
  }
  const title = words.join(" ");
  if (title.trim() === "") {
    io.err("A todo needs a title");
    return 1;
  }
  const todos = loadTodos(io.file);
  const id = Math.max(0, ...todos.map((t) => t.id)) + 1;
  saveTodos(io.file, [...todos, { id, title: title.trim(), done: false, priority }]);
  io.out(`Added ${id}`);
  return 0;
}

function list(io: Io): number {
  for (const t of loadTodos(io.file)) io.out(format(t));
  return 0;
}

function done(idText: string, io: Io): number {
  const todos = loadTodos(io.file);
  const todo = todos.find((t) => String(t.id) === idText);
  if (!todo) {
    io.err(`No todo with id ${idText}`);
    return 1;
  }
  todo.done = true;
  saveTodos(io.file, todos);
  io.out(`Done ${todo.id}`);
  return 0;
}

function undo(idText: string, io: Io): number {
  const todos = loadTodos(io.file);
  const todo = todos.find((t) => String(t.id) === idText);
  if (!todo) {
    io.err(`No todo with id ${idText}`);
    return 1;
  }
  todo.done = false;
  saveTodos(io.file, todos);
  io.out(`Reopened ${todo.id}`);
  return 0;
}

function format(t: Todo): string {
  return `${t.id}. [${t.done ? "x" : " "}]${t.priority === "high" ? "!" : ""} ${t.title}`;
}
