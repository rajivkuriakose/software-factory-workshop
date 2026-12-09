# Workshop run sheet

A live demo of an all-GitHub software factory, using the language of Matt Pocock's [`software-factory` skill](https://github.com/mattpocock/skills/tree/main/skills/in-progress/software-factory). About 45 minutes. One full chain runs live: ticket → implementer → review fails → rework → review passes → human merge.

## Before the workshop

- [ ] `gh auth status` shows you logged in.
- [ ] The day before: `gh workflow run claude-smoke.yml`, then `gh run watch`. It must pass. It proves the Claude token, the Claude GitHub App and the agent's `gh` access work now, in about 30 seconds, without using a ticket. If it fails on authentication, run `claude setup-token` and `gh secret set CLAUDE_CODE_OAUTH_TOKEN` again, then rerun it.
- [ ] Ticket [#18](https://github.com/rajivkuriakose/software-factory-workshop/issues/18) (`clear-done`) is open and **not** labelled. [#19](https://github.com/rajivkuriakose/software-factory-workshop/issues/19) (due dates) is the spare.
- [ ] Tabs open: the [repo README](https://github.com/rajivkuriakose/software-factory-workshop), [Issues](https://github.com/rajivkuriakose/software-factory-workshop/issues), [Actions](https://github.com/rajivkuriakose/software-factory-workshop/actions), [factory-design.md](https://github.com/rajivkuriakose/software-factory-workshop/blob/main/docs/factory-design.md), and the fallback PR [#16](https://github.com/rajivkuriakose/software-factory-workshop/pull/16).

## Timeline

Rehearsal timings (ticket [#15](https://github.com/rajivkuriakose/software-factory-workshop/issues/15) → PR [#16](https://github.com/rajivkuriakose/software-factory-workshop/pull/16)): implementer about 60 s, review about 45 s, rework about 60 s, second review about 45 s. Whole chain: about 3½ minutes.

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | README, top | The problem: tickets wait for someone to build them, and PRs wait for review. A **software factory** is a system of agents that turns tickets into merged code. The skill is a shared language for designing one, not a tool. |
| 0:05 | README, "The services" | Six **slots**, each filled with a product. One product, GitHub, fills five of them. **Runner**: a disposable machine; a run remembers nothing except what's in the **ticket tracker** and the **git host**. |
| 0:10 | README, "The tasks" and the state diagram | A **task** is defined once and run many times. A **trigger** starts a **run**. A run never waits for a human: it ends, and the human's next change triggers a new run. Labels are the factory's state. |
| 0:15 | Issue [#18](https://github.com/rajivkuriakose/software-factory-workshop/issues/18) | Read the ticket form: what should change, acceptance criteria, out of scope. A human decides it's ready: **add `ready-for-agent` now.** |
| 0:16 | Actions tab | The implementer run starts. Open [implementer.yml](https://github.com/rajivkuriakose/software-factory-workshop/blob/main/.github/workflows/implementer.yml): trigger, prompt, `--max-turns`, the duplicate guard. |
| 0:17 | Pull requests | A draft PR appears, authored by `claude[bot]`, containing `Closes #18`. `ci` starts: **brake 1, automated checks**. |
| 0:18 | The PR's conversation | The **automated review** comment arrives: **brake 2**. It usually fails on [REVIEW.md](https://github.com/rajivkuriakose/software-factory-workshop/blob/main/REVIEW.md) standard 8 (README not updated), because the implementer was never told about it. The review knows a standard the implementer doesn't. |
| 0:19 | Actions tab, then the PR | `review:fail` started a **rework** run. It fixes only what the review named and pushes. Labels: `rework:1`. Open [rework.yml](https://github.com/rajivkuriakose/software-factory-workshop/blob/main/.github/workflows/rework.yml): the cap at 2, then `needs-human`. |
| 0:20 | The PR | Second review: PASS. The chain ends here, by design. |
| 0:21 | Files changed, then Ready for review, Approve, Squash and merge | **Brake 3, human review.** The implementer opens a *draft* PR, so first click **Ready for review**. Read the diff, approve and merge live. The ticket closes itself. Only a human can approve: `claude[bot]` authored the PR and has no merge tool. |
| 0:25 | [factory-design.md](https://github.com/rajivkuriakose/software-factory-workshop/blob/main/docs/factory-design.md) | The skill's five questions for each task: trigger, what it does, what it triggers next, where a human re-enters, what stops duplicate runs. |
| 0:32 | README, "Start slow" | Every trigger is an accelerator. The history adds them one at a time: checks, implementer, review, rework. Only a human starts the chain; every loop is capped. |
| 0:35 | factory-design.md, "Verified behaviour" | What surprised us building it: the default token starts no workflows, the action revokes its token at the end, checkout's saved credentials, untrusted-PR restrictions. These are the details the design questions flush out. |
| 0:40 | [design-your-own.md](https://github.com/rajivkuriakose/software-factory-workshop/blob/main/docs/workshop/design-your-own.md) | Next steps: start from your problem, not the factory. README → "Run it on your own repo" and "Ask your org admin". |

## If something goes wrong

| Symptom | Do |
| --- | --- |
| No implementer run within a minute | Check the Actions tab for a skipped run. The label must be exactly `ready-for-agent`; if the ticket already has `agent-working`, remove it and add `ready-for-agent` again. Otherwise show the [rehearsal implementer run](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48331800918). |
| A run fails on authentication | The token expired: show the fallback links below, and renew the secret after the workshop. |
| Review passes first time | Fine: show that the chain ends at a pass, then the [rehearsal's failing review](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48331978149) and [rework](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48332120382). |
| A run is slow | Carry on with the next row and come back. |
| The PR ends with `needs-human` | This is the cap working: say so, and show where a human takes over. |
| Merge button is greyed out | The PR is still a draft (click **Ready for review**), or `ci` hasn't finished. |

The most recent full chain, on the final workflows: [#17](https://github.com/rajivkuriakose/software-factory-workshop/issues/17) → [#27](https://github.com/rajivkuriakose/software-factory-workshop/pull/27) (review failed on the README, rework fixed it, review passed, merged by a human).

Fallback links, from the rehearsal on [#15](https://github.com/rajivkuriakose/software-factory-workshop/issues/15) → [#16](https://github.com/rajivkuriakose/software-factory-workshop/pull/16):

- [implementer run](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48331800918)
- [automated review: FAIL](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48331978149)
- [rework run](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48332120382)
- [automated review: PASS](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48332301357)
- [the cap at work](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48323973427) (`rework:2` → `needs-human`, no agent run)
