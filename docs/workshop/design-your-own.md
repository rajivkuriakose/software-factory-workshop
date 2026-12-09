# Design your own factory

A worksheet in the language of the [`software-factory` skill](https://github.com/mattpocock/skills/tree/main/skills/in-progress/software-factory). This repo's answers are in [factory-design.md](../factory-design.md).

## 1. Name your problem

Don't start from the factory. Start from what hurts: untriaged tickets, PRs waiting for review, a stricter lint rule you can't switch on, bug reports nobody reads. The skill's [EXAMPLE-TASKS.md](https://github.com/mattpocock/skills/blob/main/skills/in-progress/software-factory/EXAMPLE-TASKS.md) lists the task that solves each.

> My problem:
>
> The first task that solves it:

## 2. Fill every slot

| Service                | Product |
| ---------------------- | ------- |
| Ticket tracker         |         |
| Ticket source          |         |
| Git host               |         |
| Orchestrator           |         |
| Runner                 |         |
| Observability platform | (a product, or a deliberate "none") |

## 3. Answer the five questions for your first task

| Question | Answer |
| --- | --- |
| What triggers it? | |
| What does it do, and which services does it read and write? | |
| What does it trigger next? | |
| Where does a human re-enter? | |
| What stops two runs doing the same work? | |

For each ticket source: what stops it filing the same ticket twice?

## 4. Which brake catches this task's mistakes?

- Automated checks (deterministic: types, lint, tests):
- Automated review (a separate run reading the diff cold):
- Human review (what it catches becomes new checks and sharper review):

## 5. Start slow

What's the next trigger you'd add after this one, and how will you throttle it at first (one ticket in ten, a clock once a day, a cap of N tries before a human)?

>
