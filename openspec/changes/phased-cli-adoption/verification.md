# Verification evidence

## Framework and consumer checks

- `node --test bridge/test/bridge.test.js bridge/test/runtime.test.js` passed seven tests. The resolver tests cover candidate selection, missing override, development fallback, and the launch and handshake of a bundled-executable fixture at a path with spaces.
- Final Python test run discovered 198 tests. Of these, 187 passed and 11 skipped (seven abstract helper tests and four tests requiring the optional `websockets` dependency).
- The `1.1.0` Python wheel installed into a fresh Windows environment. Its `adhara.exe` reported the package version and returned the expected greeting from a piped JSON payload.
- The `1.1.0` npm tarball installed offline in an isolated directory. Imports through the installed package exposed both `Bridge.commandHandler()` and `locateBackend()`, and an empty packaged configuration produced `BRIDGE_BACKEND_NOT_FOUND`.
- `node scripts/check-cli-consumers.mjs E:/Workspace/InternalTools/Vyasa E:/Workspace/InternalTools/Chakra` passed on disposable data. Vyasa's version and workspace list matched its query CLI. Python rejected an invalid project payload, the bridge refused an undeclared command, and startup failed for a missing executable.
- Chakra's version, doctor and sync status matched the legacy API v3 envelope data. The check used the real application factory with fake Sheets, fake mail and disposable SQLite. Its production process-per-call decision and existing CLI contract still govern Chakra.

## Local scope and compatibility

- The SQLite tests verify reads on an existing snapshot, refusal to create a missing snapshot, attempted INSERT and migration failure, and byte-identical data after inspection.
- Temporary product prototypes were reverted individually when the scope was narrowed. Each reverse patch passed its check, applied cleanly, and passed the original patch's forward applicability check afterward. The shipped checks require no product edits.
- Drishti is excluded because it is a React website. Consumer packaging and live migrations are outside this framework change.
