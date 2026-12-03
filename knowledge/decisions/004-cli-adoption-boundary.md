# Migrate products through the existing runtime boundary

Status: implementation decision. Date: 2026-12-03. Decision ID: ADR-004.

## Context

Desktop products have incompatible public CLI envelopes, cache ownership and job lifecycles. They share the need for typed named operations, an executable selected before startup, and a transport whose failures are distinct from product outcomes.

## Decision

Adopt one registered Python operation at a time. Keep the legacy CLI serving its existing contract during parity checks. Electron main binds a finite set of UI commands to fixed registered actions and owns the subprocess launch policy. The Python application retains authorization and validation. Bundled and explicitly chosen backends resolve in Node. Development lookup is opt-in, and readiness is established by the protocol handshake.

Start with read-only, disposable-fixture pilots. A successful source or packaged-runtime test can justify developing the next slice. A desktop cutover also requires tests through the consumer's own IPC and packaged distribution. Shared archive, sync, or queue features require matching behavior in more than one product before extraction.

## Consequences

Products can adopt the bridge independently of their release cycles and keep their own data formats, command interfaces and business rules. Some products need a compatibility adapter for errors and result shapes. Read-only pilots leave writes, migration, retries and recovery to later verified product slices.

See [phased Python CLI adoption](../concepts/cli-adoption.md) and [runtime ownership](003-runtime-ownership.md).
