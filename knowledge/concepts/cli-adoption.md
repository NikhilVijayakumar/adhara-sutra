---
type: Concept
title: Phased Python CLI adoption
description: Ownership, compatibility and verification for moving desktop product logic behind registered Python actions.
status: current
tags: [migration, electron, protocol]
---

# Phased Python CLI adoption

## Ownership

Python owns durable state, data validation, authorization, workflow decisions and external integrations. A registered action is the entry point for a product operation. Electron main owns process lifetime, chooses a trusted launch spec, checks IPC sender and session as applicable, and turns UI command inputs into action payloads. Preload exposes selected operations. The renderer displays the result, receives approved progress events and owns interaction details such as dialogs and live previews.

`adhara call` sends one JSON object to a registered action and returns normal protocol envelopes and the one-shot exit code. A long-running action that submits a job needs an open owner process for progress, polling and cancellation. `Bridge.commandHandler()` lets the main process pin actions and timeouts to named UI commands. Apply product authorization in Python even when main already checks the caller.

## Compatibility during migration

Keep existing command names, arguments, stdout/stderr conventions, exit codes and machine-readable outputs while introducing registered actions. Drive both entry points from the same Python operation. Compare the operation results and the error semantics at each boundary because a public product envelope can differ from an Adhara transport envelope. Explicitly test action payload construction, trusted app identity and missing dependencies.

Electron main resolves the first backend executable before constructing the bridge. A packaged build supplies executable locations under its trusted resource directory. Development may enable a search of its configured `PATH`. Setup checks the file and protocol handshake separately. Closing or restarting a runtime ends its process-scoped jobs. A client timeout leaves the outcome unknown and callers should reconcile state before retrying a write.

## Adoption order

1. Start with a read-only operation over a disposable dataset. Check output, error codes and unchanged source data against the old path.
2. Add stateful operations after testing the previous data format, access rules, rollback on partial failure and durability after restart.
3. Add long-running operations after confirming cancellation semantics, event correlation, result lookup, recovery and idempotency expectations.
4. Extract a framework feature when two consumer contracts establish the same mechanics. Preserve product-owned formats, policies and workflows in each product.

For sync, distinguish authoritative data, local edits awaiting acknowledgment and conflicts that need a product decision. For import and export, use versioned manifests and keep verification usable independently from writes. Use framework connectors, path boundaries, artifacts and job services where their guarantees match the consumer contract.

Use `SQLiteDatabase(read_only=True)` for an existing cache or index during adoption. The connection refuses missing files and writes to its primary database. Its application-owned queries can inspect a point-in-time SQLite backup without participating in the legacy application's migrations or data ownership.

See [Electron integration](electron-integration.md), [CLI protocol](cli-protocol.md), [migration framework](migration-framework.md), and [state and jobs](state-and-jobs.md).
