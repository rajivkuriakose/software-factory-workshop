# Factory design

This repo's factory, described in the language of Matt Pocock's `software-factory` skill.

## Verified behaviour

Facts checked on real runs in this repo, not taken from docs alone.

- Authentication: `claude_code_oauth_token` with a token from `claude setup-token` works on a GitHub-hosted runner ([smoke run](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48321755826)).
- With no `github_token` input, the action exposes a Claude GitHub App token as `steps.<id>.outputs.github_token`. Later steps use it so their label changes and pushes start further workflows (events made with the default `GITHUB_TOKEN` start none).
- In agent mode (a workflow with a `prompt`), the action does not create a branch. It sets `GH_TOKEN` to the App token and configures git to push with it, so the implementer prompt creates the `claude/` branch and opens the draft PR itself with `gh pr create`. (Checked in the action's source at `v1`.)
- `allowed_bots: claude` matches the `claude[bot]` actor: the action drops the `[bot]` suffix before comparing.
