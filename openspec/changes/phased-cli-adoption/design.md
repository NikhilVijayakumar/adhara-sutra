# Design

Electron main supplies a trusted executable and fixed arguments, establishes the protocol session, and builds payloads for named commands. Python owns validation, state, and decisions. Preserve product CLI contracts through existing adapters. The initial checks compare Vyasa's source `serve --persistent` CLI and Chakra's test-backed application factory with their existing query and legacy adapters.

Managed read-only SQLite opens existing databases without creating or migrating them. Future consumer adoption can use point-in-time copies to verify read behaviors before considering writes. The current delivery changes only framework code and documentation. See the [rollout](../../../docs/cli-adoption.md) and [architecture decision](../../../knowledge/decisions/004-cli-adoption-boundary.md).
