# Software factory workshop

A worked example of an **all-GitHub software factory**: a system of agents that turns tickets into PRs, where every term comes from Matt Pocock's [`software-factory` skill](https://github.com/mattpocock/skills/tree/main/skills/in-progress/software-factory).

You file a ticket and add the `ready-for-agent` label. An implementer run builds it and opens a draft PR. An automated review run reads the PR cold. If the review fails, a rework run fixes what it named, at most twice. A human merges.

The product it works on is deliberately tiny: a todo CLI.

## The services

| Service                | Product                                 |
| ---------------------- | --------------------------------------- |
| Ticket tracker         | GitHub Issues                           |
| Ticket source          | humans filing issues ([ticket form](.github/ISSUE_TEMPLATE/feature.yml)) |
| Git host               | GitHub                                  |
| Orchestrator           | GitHub Actions workflow triggers        |
| Runner                 | GitHub-hosted Actions runner            |
| Observability platform | none: Actions run pages suffice         |

## The tasks

| Task | Workflow | Trigger |
| --- | --- | --- |
| Automated checks (brake 1) | [ci.yml](.github/workflows/ci.yml) | any PR, push to `main` |
| Implementer | [implementer.yml](.github/workflows/implementer.yml) | `ready-for-agent` added to an issue |
| Automated review (brake 2) | [review.yml](.github/workflows/review.yml) | implementer PR opened or pushed; `review` label |
| Rework | [rework.yml](.github/workflows/rework.yml) | `review:fail` added to an implementer PR |
| Human review (brake 3) | branch protection on `main` | a human approves and merges |

[docs/factory-design.md](docs/factory-design.md) answers the skill's five questions for every task.

## How a ticket moves

Labels are the factory's state. Each arrow is a run.

```mermaid
stateDiagram-v2
    [*] --> ready_for_agent: human labels the ticket
    ready_for_agent --> draft_PR: implementer run (adds agent-working)
    draft_PR --> review_pass: automated review run
    draft_PR --> review_fail: automated review run
    review_fail --> draft_PR: rework run (rework:1, then rework:2)
    review_fail --> needs_human: third fail hits the cap
    review_pass --> merged: human approves and merges
    needs_human --> merged: human finishes it
    merged --> [*]
```

## Start slow

Every trigger is an accelerator, and the skill says to add them one at a time, behind brakes. This repo's history shows that order:

1. [#1](../../pull/1): automated checks, before any agent exists
2. [#3](../../pull/3): implementer, so humans still review every PR
3. [#6](../../pull/6): automated review
4. [#7](../../pull/7): rework, the only loop, capped at 2 tries

Only a human can start the chain. There is no clock and no automated ticket source. Every agent step has `--max-turns` and a job timeout.

## Commands

The todo CLI (`npm run todo -- <command>`, store path from `TODO_FILE`):

| Command | Does |
| --- | --- |
| `add [--priority <high or low>] <title>` | adds a todo (priority defaults to `low`) and prints its id |
| `list` | prints every todo; high priority ones show `!` after the checkbox |
| `done <id>` | marks a todo done |
| `undo <id>` | reopens a done todo |

`npm run check` runs typecheck, lint and tests. CI, every agent and every human use it.

## Run it on your own repo

1. Copy `.github/workflows/`, `.github/ISSUE_TEMPLATE/`, `scripts/setup-labels.sh`, `CLAUDE.md` and `REVIEW.md`. Change `npm run check` to your own gate command.
2. Run `./scripts/setup-labels.sh` (needs `gh`).
3. Install the [Claude GitHub App](https://github.com/apps/claude) on the repo. The workflows authenticate as the App because GitHub starts no further workflows from events made with the default `GITHUB_TOKEN`, and that would break the chain.
4. Run `claude setup-token` and save the result with `gh secret set CLAUDE_CODE_OAUTH_TOKEN`. An `ANTHROPIC_API_KEY` secret works too (change the input to `anthropic_api_key`).
5. Protect `main`: require the `ci` check and one approving review.
6. File a ticket with the form, add `ready-for-agent`, and watch the Actions tab.

An issue's text goes straight into an agent that can push code, so the implementer only takes tickets written by owners, members and collaborators. See [Trust](docs/factory-design.md#trust).

### Ask your org admin

In a GitHub organization, an admin usually has to:

- install the Claude GitHub App for your repo, or allow members to request it
- allow repository secrets, or provide `CLAUDE_CODE_OAUTH_TOKEN` / `ANTHROPIC_API_KEY` as an organization secret
- confirm whether members may use their own Claude subscription token, or whether the org provides an API key

## Workshop material

- [Team overview](https://claude.ai/artifact/1KxREq1eo9enwaunX5N9DL): what we built, what surprised us, and the demo sequence, for the team to read before or after
- [docs/workshop/run-sheet.md](docs/workshop/run-sheet.md): the live demo script
- [docs/workshop/design-your-own.md](docs/workshop/design-your-own.md): a worksheet for designing your own factory
