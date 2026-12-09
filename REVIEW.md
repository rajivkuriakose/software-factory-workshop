# Review standards

The automated review holds every PR to these. A PR fails if it breaks any of them.

1. Every acceptance criterion in the linked issue is met.
2. New behaviour has a test that would fail without the change.
3. Tests use real files in a temp directory: no mocks.
4. Errors go to stderr with a non-zero exit code; success output goes to stdout.
5. Nothing changes beyond what the ticket asks for, and its "Out of scope" section is respected.
6. Nothing under `.github/` changes.
7. The `ci` check on the PR is green (read it with `gh pr checks`; don't run the code).
8. User-facing changes update the Commands section of README.md.
