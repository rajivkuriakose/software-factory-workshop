# Working in this repo

This is a tiny todo CLI (`src/`) that the software factory in `.github/workflows/` builds on. Tickets arrive as GitHub issues; agents implement, review and rework them.

## Rules

- Run `npm run check` (typecheck, lint, tests) before every commit. It must pass.
- Write the failing test first. Tests use Vitest with real temp files: no mocks.
- Errors go to stderr with a non-zero exit code.
- Keep changes to what the ticket asks for.
- Never edit anything under `.github/`.

## Commands

- `npm run check`: the gate every run must pass
- `npm run todo -- <command>`: run the CLI (`TODO_FILE` sets the store path)
