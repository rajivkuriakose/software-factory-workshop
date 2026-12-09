#!/usr/bin/env bash
# Creates the labels the factory uses as its state on the ticket tracker.
# Safe to re-run: --force updates existing labels.
set -euo pipefail

label() { gh label create "$1" --color "$2" --description "$3" --force; }

label ready-for-agent "0e8a16" "Ticket is specified; start an implementer run"
label agent-working   "fbca04" "An implementer run holds this ticket"
label review          "c5def5" "Human asks for an automated review of this PR"
label "review:pass"   "0e8a16" "Automated review passed; waiting for a human"
label "review:fail"   "d93f0b" "Automated review failed; start a rework run"
label "rework:1"      "f9d0c4" "One rework run has happened"
label "rework:2"      "e99695" "Two rework runs have happened (the cap)"
label needs-human     "b60205" "The factory stopped here; a human takes over"
