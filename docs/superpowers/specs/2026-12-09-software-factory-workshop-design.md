# Software factory workshop demo repo — design

Date: 2026-12-09
Status: approved by Rajiv 2026-12-09

## Intent

Rajiv is running an awareness workshop for his team on Matt Pocock's
`software-factory` skill (`~/.claude/skills/software-factory`). The skill is a
shared language for designing a factory: services as slots filled with
products, tasks whose runs move work through them, and three brakes
(automated checks, automated review, human review).

After the workshop the team should be able to **design and run their own
all-GitHub factory for a new repo**. The workshop itself is a live demo by
Rajiv, no hands-on. So the repo serves two audiences:

1. Rajiv, demoing live: the factory must run on real issues and PRs, quickly
   and reliably, with a fallback if a live run is slow or fails.
2. The team, afterwards: the repo is the worked example they read and copy.
   Every term from the skill points at a file they can open.

## Goals

- A new **public** repo, `rajivkuriakose/software-factory-workshop`, holding a
  small TypeScript app and a working factory built on the skill's
  "All on GitHub" design:

  | Service                | Product                                 |
  | ---------------------- | --------------------------------------- |
  | Ticket tracker         | GitHub Issues                           |
  | Ticket source          | humans filing issues (issue form)       |
  | Git host               | GitHub                                  |
  | Orchestrator           | GitHub Actions workflow triggers        |
  | Runner                 | GitHub-hosted Actions runner            |
  | Observability platform | none: Actions run pages suffice         |

- Three agent tasks plus one deterministic brake, each one workflow file:
  - **Automated checks** (`ci.yml`): typecheck, lint, tests on every PR.
  - **Implementer task** (`implementer.yml`)
  - **Automated review task** (`review.yml`)
  - **Rework task** (`rework.yml`)
- A design document in the repo written strictly in the skill's vocabulary:
  the slot table above, and the skill's five questions answered for every
  task (trigger, what it does / reads / writes, what it triggers next, where
  a human re-enters, what stops two runs doing the same work).
- A workshop run sheet for Rajiv and a "design your own" worksheet for the
  team.
- Evidence from a full rehearsal kept in the repo (closed issues, merged and
  rejected PRs, run links) as the fallback when a live run misbehaves.

## Non-goals

- Hands-on exercises, per-attendee setup, or multi-user secrets.
- Explore, decompose, ratchet, fix, architecture or retro tasks. The run
  sheet names them as "the next trigger you'd add" and points at
  `EXAMPLE-TASKS.md`, nothing more.
- Any other runner, orchestrator or ticket tracker (Linear, E2B, own server).
- Auto-merge. A human always merges.
- A real product: the app exists only to give the brakes something to bite.

## Anti-goals (a failure even if it works)

- A slop cannon: any loop of runs without a cap, or a trigger that fires on
  its own output.
- A secret visible in a log, comment or commit.
- A demo that only works on Rajiv's machine: the team must be able to
  reproduce it from the repo's README alone.
- Workflows so clever the team can't read them in the session. Each file
  should be readable top to bottom on one screen where possible.
- Terminology drift: README and run sheet use the skill's canonical terms and
  never the _Avoid_ words (no "jobs" as task names, no "sandbox", no
  "dispatcher").

## Constraints

Verified in the claude-code-action docs (2026-12-09):

- Agent step: `anthropics/claude-code-action@v1`. With a `prompt` input it
  runs in automation mode; without, it waits for `@claude`.
- Auth: `claude_code_oauth_token` (secret `CLAUDE_CODE_OAUTH_TOKEN`, made with
  `claude setup-token`, billed to the subscription of whoever made it) or
  `anthropic_api_key` (secret `ANTHROPIC_API_KEY`, billed per token).
- **Chaining needs the Claude GitHub App.** GitHub does not start workflows
  from events made with the default `GITHUB_TOKEN`. When `github_token` is
  omitted the action authenticates as the Claude GitHub App, whose pushes,
  PRs and labels do start further workflows. So the App must be installed on
  the repo, and the workflows must not pass `github_token`.
- Runs triggered by a bot actor are rejected unless the bot is listed in
  `allowed_bots`. Chained runs (review started by the implementer's PR, rework
  started by review's label) need `allowed_bots: claude` or equivalent;
  builder confirms the exact bot name.
- Permissions the docs show: `contents`, `pull-requests`, `issues` write and
  `id-token: write` (needed for App auth); `actions: read` lets Claude read CI
  results.
- Not confirmed in the docs: whether automation mode opens the PR itself or
  only pushes a branch. Builder verifies; if it doesn't, the implementer
  prompt tells Claude to run `gh pr create --draft`.
- Rajiv's working rules apply to building this repo: TDD for app code, no
  mocks in end-to-end tests, pristine test output, frequent commits.

## Approaches considered

| Approach | Trade-off | Outcome |
| --- | --- | --- |
| **A. Claude Code GitHub Action, one workflow per task** | Maps one-to-one onto the skill's terms, so the team can see each task, trigger and brake as a file. Costs 4 workflows to write and debug, and the App install plus a secret. | **Picked by Rajiv** |
| B. Copilot coding agent | Fewest moving parts, but a bundled platform hides the tasks, so there's nothing to design. Needs Copilot seats. | Rejected |
| C. Claude Code cloud scheduled tasks | Runs live off GitHub, so it isn't the all-GitHub factory the team should copy. | Rejected |

Workshop format: Rajiv picked a live demo for awareness, no hands-on.

## Design

### The demo app (builder's call, proposed)

A tiny TypeScript CLI with Vitest and ESLint, e.g. a `todo` CLI storing tasks
in a JSON file: `add`, `list`, `done`. It's small enough that an implementer
run fits in a few minutes, and it has obvious next features (priority, due
dates, `remove`, filtering) to file as tickets. Node LTS, npm, no framework.
`npm run check` runs typecheck, lint and tests; every brake and every agent
prompt uses that one command.

### Labels (the factory's state on the ticket tracker)

| Label | Set by | Meaning |
| --- | --- | --- |
| `ready-for-agent` | human | ticket is specified; start an implementer run |
| `agent-working` | implementer run | an implementer run holds this ticket |
| `review:pass` | review run | automated review passed; waiting for human |
| `review:fail` | review run | automated review failed; start a rework run |
| `rework:1`, `rework:2` | rework run | count of rework attempts |
| `needs-human` | rework run | cap hit; the factory stops here |

The label names follow Matt Pocock's triage vocabulary where they overlap
(`ready-for-agent`), so the team's existing `/triage` and `/to-tickets`
skills feed this factory directly.

### Tasks

**Automated checks (brake 1)** — `ci.yml`
- Trigger: `pull_request` opened/synchronize, and push to `main`.
- Does: `npm ci && npm run check`. No agent.
- Triggers: nothing; review and humans read its result.

**Implementer task** — `implementer.yml`
1. Trigger: the `ready-for-agent` label is added to an issue.
2. Does: reads the issue, builds it test-first until `npm run check` passes,
   pushes a branch and opens a **draft** PR that says `Closes #<n>`. Adds
   `agent-working` to the issue at start.
3. Triggers: the opened PR starts automated checks and an automated review run.
4. Human re-enters: by commenting on the issue or PR, or removing the label.
5. Duplicate guard: a concurrency group keyed on the issue number, and the
   run exits early if `agent-working` is already present.

**Automated review task (brake 2)** — `review.yml`
1. Trigger: `pull_request` opened/synchronize on a branch made by the
   implementer (`claude/` prefix), or a human adds a `review` label to any PR.
2. Does: reads the diff cold against the linked issue and a short
   `REVIEW.md` of the codebase's standards; posts a review comment, then sets
   `review:pass` or `review:fail` (removing the other). Read-only on code.
3. Triggers: `review:fail` starts a rework run. `review:pass` ends; the PR
   waits for a human.
4. Human re-enters: reads the PR and merges, or comments.
5. Duplicate guard: concurrency group keyed on PR number with
   `cancel-in-progress: true`, so a new push supersedes the old review.

**Rework task** — `rework.yml`
1. Trigger: the `review:fail` label is added to a PR.
2. Does: fixes only what the latest automated review named, runs
   `npm run check`, pushes to the same branch, adds the next `rework:<n>`
   label.
3. Triggers: the push (synchronize) starts automated checks and a new review.
4. Human re-enters: when `needs-human` is set, or anytime by commenting.
5. Duplicate guard and cap: concurrency group keyed on PR number. If
   `rework:2` is already present, the run adds `needs-human` and exits
   without touching code. So at most 2 reworks, 3 reviews, then a human.

**Human review (brake 3)**: branch protection on `main` requires the `ci`
check and one approving review; nobody but a human merges.

### Throttles ("start slow")

- Every agent step sets `--max-turns` and a job `timeout-minutes`.
- Only humans can start the chain (label `ready-for-agent`); there's no
  clock or automated ticket source.
- The run sheet demonstrates turning on one trigger at a time: workflows are
  committed in the order checks → implementer → review → rework, and the
  README walks through that order.

### Repo contents

| Path | For |
| --- | --- |
| `README.md` | what this is, the slot table, the label state machine as a diagram, setup steps to reproduce on your own repo |
| `docs/factory-design.md` | the full design in the skill's vocabulary: slots, tasks, the five answers per task |
| `docs/workshop/run-sheet.md` | Rajiv's minute-by-minute script, which issues to label when, what to show on screen, fallback links |
| `docs/workshop/design-your-own.md` | worksheet: fill the slots, pick a first task from `EXAMPLE-TASKS.md`, answer the five questions |
| `REVIEW.md` | the standards the automated review reads |
| `CLAUDE.md` | how agents work in this repo (`npm run check`, TDD) |
| `.github/workflows/*.yml` | the four files above |
| `.github/ISSUE_TEMPLATE/feature.yml` | ticket form so filed tickets are agent-ready |
| `scripts/setup-labels.sh` | creates the labels with `gh label create` |
| app source and tests | the todo CLI |

### Pre-staged tickets

Four or five open issues, each sized for one run:
- two clean ones for the live implementer demo,
- one deliberately vague enough that review fails and rework runs live,
- the rest for the team to read afterwards.

Plus one fully-completed rehearsal chain (issue → PR → review fail → rework →
review pass → human merge) left in history as the fallback.

### Testing

- App code: TDD with Vitest, real filesystem in a temp dir, no mocks.
- Factory: tested end to end for real, on the repo itself. Rehearsal covers
  every path: implementer success, review pass, review fail → rework → pass,
  and the cap reaching `needs-human`. Each path's run links go in the run
  sheet.
- Workflow files are linted with `actionlint` in CI.

### Rajiv's one-time setup

- Install the Claude GitHub App on the new repo (`/install-github-app` in
  Claude Code, or from GitHub).
- Run `claude setup-token` and add it as the `CLAUDE_CODE_OAUTH_TOKEN` secret.
- Enable branch protection on `main`.

## Decisions by Rajiv

- **Credential:** `CLAUDE_CODE_OAUTH_TOKEN`, made with `claude setup-token`
  from Rajiv's subscription. Rehearsal (~10–15 agent runs) bills to it.
- **Visibility:** public. Rajiv's GitHub account is Free, and branch
  protection on a private personal repo needs Pro; public keeps the
  human-review brake enforced and lets teammates open run links and copy the
  repo without access requests. Actions logs are therefore public: no
  workflow sets `show_full_output`, and the secret is only ever passed as an
  action input (masked).
- **Live demo:** one full chain runs live during the session: label an issue
  → implementer → checks + review fails → rework → review passes. The run
  sheet starts it early and fills the waits with explanation of the skill;
  rehearsal links cover any run that hasn't finished in time.
- **Team's own factories live in a GitHub organization:** the README gets an
  "Ask your org admin" section: install the Claude GitHub App, allow Actions
  to create and approve PRs, allow repo secrets (or provide an org secret),
  and confirm members may use their Claude subscription or an org API key.
- **One-off workshop:** no reset script.
- **Nothing about other projects** (e.g. Sahara) appears in the repo.

## Left to the builder

- Exact prompts for each agent step, the model (default unless a reason
  appears), and `--max-turns` values.
- The demo app's exact commands and features.
- How labels are set from inside a run (`gh` via allowed tools vs. a
  follow-up step reading `structured_output`).
- Verify before relying on: whether automation mode opens a PR itself; the
  bot name for `allowed_bots`; that labels added by the App start
  `labeled` workflows; that branch protection doesn't block the App pushing to
  its own branches.
