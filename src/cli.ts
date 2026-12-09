import { loadTodos, saveTodos, type Todo } from "./store.js";

export type Io = {
  file: string;
  out: (s: string) => void;
  err: (s: string) => void;
};

const COMMANDS = "add, list, done, edit";

export function run(argv: string[], io: Io): number {
  const [command, ...args] = argv;
  try {
    switch (command) {
      case "add":
        return add(args.join(" "), io);
      case "list":
        return list(io);
      case "done":
        return done(args[0] ?? "", io);
      case "edit":
        return edit(args[0] ?? "", args.slice(1).join(" "), io);
      default:
        io.err(`Unknown command "${command ?? ""}". Use one of: ${COMMANDS}`);
        return 1;
    }
  } catch (error) {
    io.err((error as Error).message);
    return 1;
  }
}

function add(title: string, io: Io): number {
  if (title.trim() === "") {
    io.err("A todo needs a title");
    return 1;
  }
  const todos = loadTodos(io.file);
  const id = Math.max(0, ...todos.map((t) => t.id)) + 1;
  saveTodos(io.file, [...todos, { id, title: title.trim(), done: false }]);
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

function edit(idText: string, title: string, io: Io): number {
  const todos = loadTodos(io.file);
  const todo = todos.find((t) => String(t.id) === idText);
  if (!todo) {
    io.err(`No todo with id ${idText}`);
    return 1;
  }
  if (title.trim() === "") {
    io.err("A todo needs a title");
    return 1;
  }
  todo.title = title.trim();
  saveTodos(io.file, todos);
  io.out(`Edited ${todo.id}`);
  return 0;
}

function format(t: Todo): string {
  return `${t.id}. [${t.done ? "x" : " "}] ${t.title}`;
}
