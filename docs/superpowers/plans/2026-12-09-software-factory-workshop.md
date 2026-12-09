# Software Factory Workshop Demo Repo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `rajivkuriakose/software-factory-workshop` into a working all-GitHub software factory (checks, implementer, automated review, rework) around a tiny TypeScript todo CLI, plus the docs Rajiv demos from and the team copies.

**Architecture:** The app is a Node CLI with one `npm run check` gate. Each factory task is one workflow file using `anthropics/claude-code-action@v1`, authenticated with `CLAUDE_CODE_OAUTH_TOKEN` and the Claude GitHub App. State lives in labels. The agent decides the verdict. Deterministic workflow steps flip the labels using the App token the action outputs, so the next workflow fires.

**Tech Stack:** TypeScript, Node `lts/*`, npm, Vitest, ESLint (typescript-eslint flat config), tsx, GitHub Actions, `gh` CLI, actionlint.

**Spec:** `docs/superpowers/specs/2026-12-09-software-factory-workshop-design.md`

## Global Constraints

- Repo is **public**, default branch `main`. Nothing about other projects (e.g. Sahara) appears anywhere in it.
- Agent step: `anthropics/claude-code-action@v1`, input `claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}`. Never pass `github_token` (App auth is what lets runs chain). Never set `show_full_output`.
- Every agent job sets `timeout-minutes` and `--max-turns` in `claude_args`.
- `npm run check` = typecheck + lint + tests; it is the only gate command named in CI, prompts and docs.
- Labels exactly: `ready-for-agent`, `agent-working`, `review:pass`, `review:fail`, `rework:1`, `rework:2`, `needs-human`, `review`.
- Rework cap: at most 2 rework runs per PR, then `needs-human`.
- Only humans merge. Branch protection on `main`: require `ci` status check and 1 approving review.
- Docs use the skill's canonical terms (task, trigger, run, runner, ticket tracker, ticket source, git host, orchestrator, observability platform) and never its _Avoid_ words as names for those things.
- Rajiv's rules: TDD for app code, no mocks in end-to-end tests, pristine test output, commit after every task.

## Review Focus

1. `todo add` with an empty or whitespace-only title → non-zero exit, message on stderr, store unchanged. (Task 2 test)
2. `todo done` with an unknown or non-numeric id → non-zero exit with a clear message, store unchanged. (Task 2 test)
3. Missing store file → `list` prints nothing and exits 0. Corrupt JSON → non-zero exit naming the file, and the file isn't overwritten. (Task 2 test)
4. `ready-for-agent` added twice, or added again after a run → no second implementer run while `agent-working` is present. (Task 5 rehearsal check)
5. A PR that already has `rework:2` and gets `review:fail` → no code change, `needs-human` added. (Task 7 rehearsal check)

---

### Task 1: App scaffold and the `npm run check` gate

**Files:**
- Create: `package.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `.gitignore`, `.nvmrc` (`lts/*`), `src/cli.ts` (placeholder export), `test/smoke.test.ts`, `CLAUDE.md`

**Interfaces:**
- Produces: npm scripts `typecheck` (`tsc --noEmit`), `lint` (`eslint .`), `test` (`vitest run`), `check` (`npm run typecheck && npm run lint && npm run test`), `todo` (`tsx src/main.ts`).

- [ ] **Step 1:** Write `test/smoke.test.ts` with one test asserting `typeof run === "function"`, importing `run` from `../src/cli`.
- [ ] **Step 2:** Run `npm run test`. Expected: FAIL (module or export missing).
- [ ] **Step 3:** Add `export function run(): number { return 0; }` to `src/cli.ts` and the config files. Use strict TS (`"strict": true`, `"module": "nodenext"`).
- [ ] **Step 4:** Run `npm run check`. Expected: typecheck, lint and 1 test pass, with no warnings in the output.
- [ ] **Step 5:** Write `CLAUDE.md`: what the app is, "run `npm run check` before every commit; it must pass", "write the failing test first (Vitest, real temp files, no mocks)", and "never edit `.github/workflows/`".
- [ ] **Step 6:** Commit: `feat: scaffold todo CLI with npm run check gate`.

### Task 2: Todo CLI (`add`, `list`, `done`)

**Files:**
- Create: `src/store.ts`, `src/main.ts`, `test/store.test.ts`, `test/cli.test.ts`
- Modify: `src/cli.ts`
- Delete: `test/smoke.test.ts`

**Interfaces:**
- Produces:
  - `type Todo = { id: number; title: string; done: boolean }`
  - `loadTodos(file: string): Todo[]`: returns `[]` if the file is missing, throws `Error` naming the file if the JSON is corrupt
  - `saveTodos(file: string, todos: Todo[]): void`
  - `run(argv: string[], io: { file: string; out: (s: string) => void; err: (s: string) => void }): number` (exit code)
  - `src/main.ts` calls `process.exit(run(process.argv.slice(2), { file: process.env.TODO_FILE ?? "todos.json", out: console.log, err: console.error }))`
- Output format: `list` prints one line per todo, `` `${id}. [${done ? "x" : " "}] ${title}` ``. `add` prints `Added ${id}`. `done` prints `Done ${id}`. IDs are `max(id)+1`, starting at 1.

- [ ] **Step 1:** Write tests in `test/cli.test.ts`. Each test uses a fresh temp dir (`fs.mkdtempSync(os.tmpdir())`) and captures `out`/`err` in arrays:
  - `add "milk"` → exit 0, out `["Added 1"]`. Then `list` → `["1. [ ] milk"]`.
  - `done 1` after add → exit 0, out `["Done 1"]`. Then `list` → `["1. [x] milk"]`.
  - `list` with no file → exit 0, out `[]`.
  - Review Focus 1: `add ""` and `add "   "` → exit 1, err contains `title`, and the file doesn't exist afterwards.
  - Review Focus 2: `done 99` → exit 1, err contains `99`. `done abc` → exit 1, err contains `abc`. Store unchanged in both.
  - Review Focus 3: the file contains `{not json` → `list` exits 1, err contains the file path, and the file's contents are unchanged.
  - Unknown command `foo` → exit 1, err lists `add, list, done`.
- [ ] **Step 2:** Run `npm run test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `store.ts`, `cli.ts` and `main.ts` to the interfaces above. Delete the smoke test.
- [ ] **Step 4:** Run `npm run check`. Expected: all pass and the output is clean. Then run `TODO_FILE=$(mktemp -d)/t.json npm run -s todo -- add milk` and check it prints `Added 1`.
- [ ] **Step 5:** Commit: `feat: todo CLI with add, list, done`.

### Task 3: Automated checks brake, labels, branch protection

**Files:**
- Create: `.github/workflows/ci.yml`, `scripts/setup-labels.sh`

**Interfaces:**
- Produces: a status check named `ci`, and the label set from Global Constraints.

- [ ] **Step 1:** Write `ci.yml`:
  - `on: pull_request` (opened, synchronize, reopened, ready_for_review) and `push` to `main`.
  - Job id `ci`: checkout, `actions/setup-node` with `node-version-file: .nvmrc` and `cache: npm`, `npm ci`, `npm run check`, then actionlint on `.github/workflows/`.
  - Install actionlint with the download script documented in the actionlint README. Check the README for the exact command before writing it.
  - `permissions: contents: read`.
- [ ] **Step 2:** Run `actionlint` locally (`brew install actionlint` if it's missing). Expected: no output.
- [ ] **Step 3:** Write `scripts/setup-labels.sh`: `set -euo pipefail`, then one `gh label create <name> --color <hex> --description <text> --force` per label. Use descriptions from the spec's label table and add `review` ("human asks for an automated review"). Run it. Then run `gh label list`; expected: all 8 labels are listed.
- [ ] **Step 4:** Commit, push to a branch and open a PR. Expected: the `ci` check is green. Merge it.
- [ ] **Step 5:** Turn on branch protection: `gh api -X PUT repos/rajivkuriakose/software-factory-workshop/branches/main/protection`, requiring status check `ci`, 1 approving review, `enforce_admins: false`, `restrictions: null`. Check with `gh api .../branches/main/protection --jq .required_status_checks.contexts`. Expected: `["ci"]`.

### Task 4: Connect Claude (Rajiv does steps 1–2)

**Files:**
- Create: `.github/workflows/claude-smoke.yml` (deleted at the end of this task)

- [ ] **Step 1 (Rajiv):** Install the Claude GitHub App on this repo only (github.com/apps/claude, or `/install-github-app` in Claude Code).
- [ ] **Step 2 (Rajiv):** Run `claude setup-token`, then `gh secret set CLAUDE_CODE_OAUTH_TOKEN`. Paste the token at the prompt so it never appears in shell history.
- [ ] **Step 3:** Settings → Actions → General: set "Allow GitHub Actions to create and approve pull requests" with `gh api -X PUT repos/rajivkuriakose/software-factory-workshop/actions/permissions/workflow -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true`.
- [ ] **Step 4:** Write `claude-smoke.yml` on `main` (via PR):
  - `workflow_dispatch`, with the permissions block from the spec.
  - The prompt: "Reply with the single word OK."
  - Pass `--max-turns 2`.
  - After the action, add a step that echoes `steps.claude.outputs.conclusion`, and whether `steps.claude.outputs.github_token` is non-empty (print `true`/`false`, never the value).
- [ ] **Step 5:** Run `gh workflow run claude-smoke.yml`, then `gh run watch`. Expected: success, conclusion `success`, App token present `true`, and no secret in the log (`gh run view --log | grep -c sk-` → 0).
- [ ] **Step 6:** Record verified facts in `docs/factory-design.md` under "Verified behaviour": the auth works, and the App token output exists. Delete `claude-smoke.yml`. Commit.

### Task 5: Implementer task

**Files:**
- Create: `.github/workflows/implementer.yml`, `.github/ISSUE_TEMPLATE/feature.yml`

**Interfaces:**
- Consumes: the labels (Task 3), the secret and App (Task 4), `npm run check` and `CLAUDE.md` (Task 1).
- Produces: a draft PR from branch `claude/issue-<n>-...` whose body contains `Closes #<n>`. Review (Task 6) depends on that prefix and that body line.

- [ ] **Step 1:** Write `feature.yml`, an issue form with required fields: "What should change", "Acceptance criteria" (checklist) and "Out of scope". It must not add labels automatically, because a human decides when a ticket is ready.
- [ ] **Step 2:** Write `implementer.yml`:
  - Trigger: `on: issues: types: [labeled]`.
  - Job `if`: `github.event.label.name == 'ready-for-agent' && !contains(github.event.issue.labels.*.name, 'agent-working')`.
  - `concurrency: { group: implementer-issue-${{ github.event.issue.number }}, cancel-in-progress: false }`, `timeout-minutes: 30`.
  - Permissions: contents, pull-requests and issues `write`; `id-token: write`; `actions: read`.
  - Steps: checkout, setup-node, `npm ci`, then the claude step (`id: claude`).
  - Prompt requirements, written by the builder:
    - Read issue #n and `CLAUDE.md`.
    - Add the `agent-working` label first.
    - Work test-first until `npm run check` passes.
    - Commit on a new `claude/issue-<n>-<slug>` branch and push.
    - Open a **draft** PR that includes `Closes #<n>` and a summary of what was tested.
    - If the ticket is too unclear to build, comment on the issue explaining why, add `needs-human`, and stop.
  - `claude_args`: `--max-turns 40` and an `--allowedTools` list covering Edit, Write, Read, Grep, Glob, `Bash(npm run check)`, `Bash(npm test:*)`, `Bash(git:*)`, `Bash(gh issue:*)` and `Bash(gh pr create:*)`.
- [ ] **Step 3:** Run `actionlint`. Expected: no output. Commit via PR and merge it after `ci` is green.
- [ ] **Step 4 (real run):** File the issue "Add `remove <id>` command" using the form and label it `ready-for-agent`. Expected:
  - a run starts within a minute;
  - `agent-working` appears on the issue;
  - a draft PR opens from a `claude/` branch with `Closes #`;
  - `ci` is green on it.
  - Check whether the action opened the PR by itself or through `gh pr create`, and record that under "Verified behaviour".
- [ ] **Step 5 (Review Focus 4):** Remove `ready-for-agent` and add it again. Expected: the run shows as skipped (the job `if` is false) and no second PR opens.
- [ ] **Step 6:** Leave that PR open for Task 6. Commit any doc notes.

### Task 6: Automated review task

**Files:**
- Create: `.github/workflows/review.yml`, `REVIEW.md`

**Interfaces:**
- Consumes: Task 5's `claude/` branch prefix and the `Closes #<n>` line.
- Produces:
  - Exactly one of `review:pass` / `review:fail` on the PR.
  - A PR comment starting with `<!-- factory:review -->`, then `**Automated review: PASS|FAIL**`, then the summary and a numbered findings list.
  - Rework (Task 7) reads the newest comment with that marker.

- [ ] **Step 1:** Write `REVIEW.md` with 5–8 standards, each a single line. Include:
  - Every acceptance criterion in the linked issue is met.
  - New behaviour has a test.
  - No mocks.
  - Errors go to stderr with a non-zero exit.
  - No changes outside the ticket's scope.
  - No changes to `.github/`.
- [ ] **Step 2:** Write `review.yml`:
  - Trigger: `on: pull_request: types: [opened, synchronize, reopened, labeled]`.
  - Job `if`: `(github.event.action != 'labeled' && startsWith(github.head_ref, 'claude/')) || github.event.label.name == 'review'`.
  - `concurrency: { group: review-pr-${{ github.event.pull_request.number }}, cancel-in-progress: true }`, `timeout-minutes: 15`.
  - Permissions: contents `read`; pull-requests and issues `write`; `id-token: write`.
  - Claude step (`id: claude`):
    - `allowed_bots`: the App's bot name, verified from the Task 5 PR's author. Expect `claude`; record the result.
    - Prompt: review PR #n against `REVIEW.md` and the issue it closes. Read only; do not edit files.
    - `claude_args`: `--max-turns 15`; `--allowedTools` limited to Read, Grep, Glob, `Bash(gh pr view:*)`, `Bash(gh pr diff:*)`, `Bash(gh issue view:*)`; and `--json-schema` for `{ verdict: "pass" | "fail", summary: string, findings: string[] }`.
  - Follow-up step:
    - `env: GH_TOKEN: ${{ steps.claude.outputs.github_token }}`. The App token is what lets the label trigger rework.
    - Parse `steps.claude.outputs.structured_output` and post the comment in the format above.
    - Remove both `review:*` labels, then add `review:<verdict>`.
    - If `structured_output` is empty or invalid, fail the job without labelling, so a broken review never triggers rework.
- [ ] **Step 3:** Run `actionlint`, commit via PR (human-labelled `review` on it is a fine first test), merge.
- [ ] **Step 4 (real run):** Push an empty commit to the Task 5 PR branch (`git commit --allow-empty`), or close and reopen it. Expected: the review run succeeds, the marker comment is posted, and exactly one `review:` label is set. Confirm the run was not rejected for a bot actor.

### Task 7: Rework task and its cap

**Files:**
- Create: `.github/workflows/rework.yml`

**Interfaces:**
- Consumes: Task 6's label and marker comment. Its push to the PR branch triggers Task 6 again (`synchronize`).

- [ ] **Step 1:** Write `rework.yml`:
  - Trigger: `on: pull_request: types: [labeled]`.
  - Job `if`: `github.event.label.name == 'review:fail' && startsWith(github.head_ref, 'claude/')`.
  - `concurrency` group `rework-pr-<n>`, `timeout-minutes: 30`.
  - Permissions: the same as the implementer's.
  - Step "cap":
    - If `contains(github.event.pull_request.labels.*.name, 'rework:2')`, comment that the cap was reached, add `needs-human`, remove `review:fail`, and end the job successfully. Every later step has `if: steps.cap.outputs.capped != 'true'`.
    - This step uses `GITHUB_TOKEN`, deliberately, because `needs-human` must trigger nothing.
  - Checkout `ref: ${{ github.head_ref }}`, then setup-node and `npm ci`.
  - Claude step (`id: claude`):
    - `allowed_bots` as in Task 6.
    - Prompt: read the newest `<!-- factory:review -->` comment and fix only its findings; run `npm run check`; commit and push to the current branch. Do not open a new PR.
    - `--max-turns 30`, with tools as for the implementer minus `gh pr create`.
  - Follow-up step with the App token: add `rework:1`, or `rework:2` if `rework:1` is already present, and remove `review:fail`.
- [ ] **Step 2:** Run `actionlint`, commit via PR, merge.
- [ ] **Step 3 (real run, fail path):** File the deliberately vague ticket "Make `list` nicer" with acceptance criteria that the implementer is likely to under-deliver on (e.g. "shows counts of open and done; hides done items unless `--all`"). Label it `ready-for-agent`. Expected chain: implementer PR → review `fail` → rework run → push → review again. Record each run link.
- [ ] **Step 4 (Review Focus 5, cap path):** On a PR, manually add `rework:1` and `rework:2`, then add `review:fail`. Expected: the cap comment appears, `needs-human` is added, and the run log shows the claude step skipped with no new commit.
- [ ] **Step 5:** Commit doc notes.

### Task 8: Team-facing docs

**Files:**
- Create: `README.md`, `docs/factory-design.md` (extends the Task 4 file), `docs/workshop/design-your-own.md`

- [ ] **Step 1:** Write `docs/factory-design.md`:
  - The spec's slot table.
  - One section per task (automated checks, implementer, automated review, rework), each answering the skill's five questions in order, with a link to its workflow file.
  - The three brakes and where each is enforced.
  - "Verified behaviour" notes from Tasks 4–7.
- [ ] **Step 2:** Write `README.md`:
  - A one-paragraph intro: what a software factory is, with a link to Matt Pocock's skills repo.
  - The slot table.
  - A Mermaid `stateDiagram-v2` of the labels: ready-for-agent → agent-working → PR → review:pass / review:fail → rework:1 → rework:2 → needs-human, with human merge at the end.
  - "Start slow": why the workflows were added in the order checks → implementer → review → rework. Cite the commits.
  - "Run it on your own repo": an ordered checklist matching Tasks 3–4 (labels script, App, secret, Actions PR permission, branch protection).
  - "Ask your org admin": install the Claude GitHub App, allow Actions to create and approve PRs, allow repo secrets or provide an org secret, and confirm members may use a Claude subscription token or an org API key.
- [ ] **Step 3:** Write `design-your-own.md`. Its parts, in order:
  - A blank slot table.
  - "Name your problem", pointing to `EXAMPLE-TASKS.md` in the skill.
  - A five-question table for one task.
  - "Which brake catches this task's mistakes?"
  - "What's the next trigger you'd add, and how will you throttle it?"
- [ ] **Step 4:** Term check: run `grep -rniE '\b(sandbox|dispatcher|scheduler|control plane|code host|forge)\b' README.md docs/factory-design.md docs/workshop`. Expected: no matches, except quotes of vendor product names.
- [ ] **Step 5:** Commit via PR and merge.

### Task 9: Pre-staged tickets, full rehearsal, run sheet

**Files:**
- Create: `docs/workshop/run-sheet.md`

- [ ] **Step 1:** File the live and read-later tickets with the form. Do not label them `ready-for-agent`:
  - "Add `--priority high|low` to `add`" (live, clean)
  - "Add `clear-done` command" (spare clean)
  - "Show due dates" (read-later)
  - "Make `list` nicer, v2" (live fail path: same vagueness as Task 7)
- [ ] **Step 2 (rehearsal):** Run the live demo exactly as the run sheet will describe, on a copy of the live ticket ("…(rehearsal)"):
  - Label it, then time each run: implementer, ci, review, rework, re-review.
  - Then Rajiv approves and merges the PR.
  - Expected: the whole chain completes without manual intervention apart from the merge. Record the timings and links.
- [ ] **Step 3:** Write `run-sheet.md`:
  - A pre-session checklist: the token isn't expired (run `gh workflow run` on any cheap dispatch, or check the last run), `gh auth status`, tabs to open.
  - A timeline that labels the fail-path ticket at minute 0, then explains the skill (slots, tasks, brakes) using `docs/factory-design.md` while runs progress.
  - Check-in points matched to the rehearsal timings.
  - The merge at the end, done live by Rajiv.
  - Fallback links from Step 2 and Task 7 for every stage.
  - A closing slide pointing at `design-your-own.md`.
- [ ] **Step 4:** Commit via PR and merge. Run `gh issue list --label needs-human` and `gh pr list`. Expected: only the intentional cap-path PR is left in `needs-human`, and the live tickets are open and unlabelled.
