## ADDED Requirements

### Requirement: Existing CLI operation parity

Adoption SHALL preserve public CLI names, output envelopes and exit semantics while reusing the product's Python operation. (FR-DEV-001, FR-ELC-001)

#### Scenario: Read action compared against the existing CLI

- **WHEN** a disposable fixture is submitted to the existing CLI and the registered action
- **THEN** their operation results match
- **AND** their respective public envelopes remain intact

### Requirement: Named desktop commands

The main process SHALL resolve UI operation IDs through its trusted command table. Python SHALL validate action payloads. (FR-ELC-002/003/004)

#### Scenario: Unknown desktop command

- **WHEN** a caller sends a command outside the main-process table
- **THEN** the bridge rejects it before dispatching an action

### Requirement: Managed read-only cache access

An application SHALL be able to open an existing SQLite cache or index as a managed read-only service. (FR-DB-001/003)

#### Scenario: An action reads a copied cache

- **WHEN** the configured SQLite file exists and the read-only option is selected
- **THEN** the service can query existing records
- **AND** attempted writes to the primary database fail

#### Scenario: The configured SQLite file is missing

- **WHEN** a read-only connection is opened against a missing file
- **THEN** startup fails without creating the database
