# Execution Plans

Use an execution plan when work spans multiple subsystems, has migration or rollout risk, or is
likely to continue across sessions. Small, local changes can use an ephemeral task plan.

1. Copy `TEMPLATE.md` into `active/YYYY-MM-DD-short-name.md`.
2. Keep progress, discoveries, decisions, and verification current while working.
3. Move the file unchanged to `completed/` when the outcome and checks are complete.
4. Record deferred concrete work in `tech-debt-tracker.md`.

Plans must remain self-contained: a new contributor should be able to continue from the repository
without access to the original chat or meeting.
