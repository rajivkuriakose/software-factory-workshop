import { run } from "./cli.js";

process.exit(
  run(process.argv.slice(2), {
    file: process.env.TODO_FILE ?? "todos.json",
    out: console.log,
    err: console.error,
  }),
);
