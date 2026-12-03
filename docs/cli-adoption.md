# Framework CLI adoption

Follow the [CLI adoption concept](../knowledge/concepts/cli-adoption.md) and [implementation checklist](../openspec/changes/phased-cli-adoption/tasks.md). The [consumer check](../scripts/check-cli-consumers.mjs) uses installed Python environments and disposable data.

```powershell
node scripts/check-cli-consumers.mjs E:/Workspace/InternalTools/Vyasa E:/Workspace/InternalTools/Chakra
```

| Phase | Deliverable | Acceptance |
| --- | --- | --- |
| 1 · Invocation | One-shot calls and a named Electron command table | Read JSON from an argument, file or stdin. Receive the existing protocol messages. Refuse unmapped UI commands. |
| 2 · Packaging | Node executable discovery and persistent startup | Resolve a path with spaces and handshake. Reject invalid overrides and require explicit opt-in for system Python lookup. |
| 3 · SQLite | Managed read-only access to existing snapshots | A missing snapshot stays missing, and attempted writes fail. |
| 4 · Compatibility | Read-only product evidence and architecture knowledge | Compare results with existing legacy CLIs using disposable data. Record which state and recovery contracts belong in each product. |

Only AdharaSutra is edited. Drishti is excluded from the desktop workflow because it is a React website.

For future product adoption, Arpana and Mula can compare sync status against copied databases. Rita's attendance writes need a durable authority. Vani's worker lock, ChitraKathaSutra's per-file archive hashes, and KathaSutra's legacy backup file layouts carry product-specific guarantees. Keep release and production wiring in each product's own workflow.

Keep named preload operations, sender/session checks and data permissions in the consumer. Exercise released package artifacts independently from the checkout. Preserve external envelopes and check a timed-out write's outcome before retrying.
