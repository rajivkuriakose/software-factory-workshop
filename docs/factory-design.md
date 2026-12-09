# Factory design

This repo's factory, described in the language of Matt Pocock's [`software-factory` skill](https://github.com/mattpocock/skills/tree/main/skills/in-progress/software-factory). A design is finished when every slot names a product and every task answers the five questions.

## Services

| Service                | Product                                 |
| ---------------------- | --------------------------------------- |
| Ticket tracker         | GitHub Issues                           |
| Ticket source          | humans filing issues with the ticket form |
| Git host               | GitHub                                  |
| Orchestrator           | GitHub Actions workflow triggers        |
| Runner                 | GitHub-hosted Actions runner            |
| Observability platform | none: Actions run pages suffice         |

One product, GitHub, fills five slots. The workflow files are the orchestrator, and each job is one run on a fresh runner. A run's only memory of earlier runs is the ticket tracker and the git host: labels, comments, branches.

**Ticket source: what stops it filing the same ticket twice?** A human files every ticket, so the human does.

## Tasks

### Automated checks: [ci.yml](../.github/workflows/ci.yml)

1. **Trigger:** a PR is opened or gets new commits; a push to `main`.
2. **Does:** `npm ci`, `npm run check`, then actionlint on the workflow files. No agent. Reads the git host and writes a status check.
3. **Triggers next:** nothing. Automated review and humans read its result.
4. **Human re-enters:** branch protection refuses a merge while it is red.
5. **Duplicate guard:** none needed. A second run on the same commit gives the same answer.

### Implementer: [implementer.yml](../.github/workflows/implementer.yml)

1. **Trigger:** a human adds `ready-for-agent` to an issue.
2. **Does:** adds `agent-working`, reads the issue and `CLAUDE.md`, builds the ticket test-first until `npm run check` passes, pushes a `claude/issue-<n>-…` branch and opens a draft PR containing `Closes #<n>`. If the ticket is too unclear, it comments saying what is missing and adds `needs-human` instead. Reads and writes the ticket tracker and the git host.
3. **Triggers next:** the PR starts automated checks and an automated review run.
4. **Human re-enters:** comments on the issue or PR; closes the PR; answers a `needs-human` question and labels the ticket again.
5. **Duplicate guard:** the job is skipped while the issue has `agent-working`, and a concurrency group keyed on the issue number queues a second trigger instead of running it alongside.

### Automated review: [review.yml](../.github/workflows/review.yml)

1. **Trigger:** a PR from a `claude/` branch is opened, reopened or pushed to, or a human adds `review` to any PR.
2. **Does:** clears the previous verdict, reads `REVIEW.md`, the diff and the linked issue cold, posts one comment starting `<!-- factory:review -->` with PASS or FAIL and numbered findings, and labels the PR `review:pass` or `review:fail`. It edits no code.
3. **Triggers next:** `review:fail` starts a rework run. `review:pass` ends the chain; the PR waits for a human.
4. **Human re-enters:** reads the review and the PR, then merges or comments.
5. **Duplicate guard:** a concurrency group keyed on the PR number cancels a review still running when a newer push arrives.

### Rework: [rework.yml](../.github/workflows/rework.yml)

1. **Trigger:** the automated review adds `review:fail` to a `claude/` PR.
2. **Does:** counts the attempt (`rework:1`, then `rework:2`), then fixes only the findings in the newest automated review comment, runs `npm run check`, and pushes to the same branch. Reads the ticket tracker and the git host, and writes the git host.
3. **Triggers next:** the push starts automated checks and a new automated review.
4. **Human re-enters:** when the cap adds `needs-human`, or at any time by commenting or closing the PR.
5. **Duplicate guard:** a concurrency group keyed on the PR number. A run that pushes nothing comments and adds `needs-human`, so the PR never sits without a verdict. **Cap:** a PR that already has `rework:2` gets a comment and `needs-human`, and no agent runs. At most 2 reworks and 3 reviews, then a human.

## Brakes

| Brake | Where it is enforced |
| --- | --- |
| Automated checks | `ci.yml`, a required status check on `main`; every agent prompt also runs `npm run check` before it pushes |
| Automated review | `review.yml`, against `REVIEW.md` and the ticket |
| Human review | branch protection on `main`: one approving review; only humans merge |

Labels that start a run (`review:fail`) are added by the agent from inside its run, with the Claude App token. Labels that must start nothing (`rework:n`, `needs-human`, clearing an old verdict) are set by plain workflow steps with the default `GITHUB_TOKEN`, which by GitHub's design starts no workflows. That split is how the factory decides which edges chain.

## Verified behaviour

Facts checked on real runs in this repo, not taken from docs alone.

- Authentication: `claude_code_oauth_token` with a token from `claude setup-token` works on a GitHub-hosted runner ([smoke run](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48321755826)).
- With no `github_token` input, the action exposes a Claude GitHub App token as `steps.<id>.outputs.github_token`. Later steps use it so their label changes and pushes start further workflows (events made with the default `GITHUB_TOKEN` start none).
- In agent mode (a workflow with a `prompt`), the action does not create a branch. It sets `GH_TOKEN` to the App token and configures git to push with it, so the implementer prompt creates the `claude/` branch and opens the draft PR itself with `gh pr create`. (Checked in the action's source at `v1`.)
- `allowed_bots: claude` matches the `claude[bot]` actor: the action drops the `[bot]` suffix before comparing.
- The action revokes its App token in its own final step, so a later workflow step cannot use `steps.<id>.outputs.github_token`. Any label meant to start the next run is therefore added by the agent inside the run. Labels that must start nothing are set by plain steps with the default token.
- The PR from an implementer run is authored by `claude[bot]`, and its pushes and labels start `pull_request` workflows (checked on PR #5).
- On a PR whose author the action can't confirm has write access (including `claude[bot]`), the action denies commands that run code from the checkout, such as `npm run check`, and the run still reports success. Rework sets `restrict_untrusted_prs: "false"` and only runs on `claude/` branches from this repo, never forks (found when rework run on PR #12 pushed nothing).
- `actions/checkout@v7` saves the default token in the checkout's git config, and the action does not replace it, so pushes went out as `github-actions[bot]`. GitHub holds runs started by those pushes for approval (`action_required`). Implementer and rework check out with `persist-credentials: false`, so git pushes with the App token the action provides.
- A `pull_request` run uses the workflow file from the PR's merge commit, which GitHub can leave built against an older `main`. A workflow change merged to `main` reaches an open PR only after its branch is updated (`gh pr update-branch`).
