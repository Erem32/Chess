---
name: continue-chess-improvements
description: Resume the Chess improvement roadmap from its checkpoint after interruption or handoff.
---

# Continue Chess improvements

Read `AGENTS.md`, `docs/IMPROVEMENT_PLAN.md` and `docs/IMPLEMENTATION_PROGRESS.md`. Inspect Git status, branches, worktrees, merge state, recent commits and relevant remote refs; reconcile the checkpoint with actual code and tests, preserving all work. For a transfer, use `chess-receive-handoff`.

Continue the highest-priority unblocked work consistent with the user's request. If only evaluation remains, identify what needs owner participation; do not invent results or scope. Work in cohesive batches, test and review the changes, update affected documentation and keep the checkpoint concise and current. Follow the project rules and authorization in `AGENTS.md`; record unverified WIP, blockers and the next step. Use `chess-handoff` if work must be transferred.
