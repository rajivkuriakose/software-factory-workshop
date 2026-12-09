# Factory design

This repo's factory, described in the language of Matt Pocock's `software-factory` skill.

## Verified behaviour

Facts checked on real runs in this repo, not taken from docs alone.

- Authentication: `claude_code_oauth_token` with a token from `claude setup-token` works on a GitHub-hosted runner ([smoke run](https://github.com/rajivkuriakose/software-factory-workshop/actions/runs/48321755826)).
- With no `github_token` input, the action exposes a Claude GitHub App token as `steps.<id>.outputs.github_token`. Later steps use it so their label changes and pushes start further workflows (events made with the default `GITHUB_TOKEN` start none).
