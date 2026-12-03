import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { Bridge, BridgeError, locateBackend } from "../index.js";

const windows = process.platform === "win32";
const backendName = windows ? "backend.exe" : "backend";

test("resolves configured backends before considering the system and rejects a broken override", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "adhara application "));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bundled = path.join("backend files", backendName);
  const override = path.join(root, `custom ${backendName}`);
  await mkdir(path.join(root, "backend files"));
  await writeFile(path.join(root, bundled), "", { mode: 0o755 });
  await writeFile(override, "", { mode: 0o755 });

  const options = { appRoot: root, bundled: ["missing", bundled] };
  assert.equal(await locateBackend({ ...options, env: {} }), path.join(root, bundled));
  assert.equal(await locateBackend({ ...options, env: { ADHARA_PYTHON: override } }), override);
  await assert.rejects(locateBackend({ ...options, env: { ADHARA_PYTHON: root } }),
    (error) => error instanceof BridgeError && error.code === "BRIDGE_BACKEND_NOT_FOUND" &&
      error.details.source === "override");
  await assert.rejects(locateBackend({ bundled: [bundled], env: {} }), TypeError);
});

test("uses only the supplied PATH for opt-in development lookup", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "adhara-dev-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const python = path.join(root, windows ? "python.exe" : "python3");
  await writeFile(python, "", { mode: 0o755 });
  const env = windows ? { Path: root, Pathext: ".BAT;.EXE" } : { PATH: root };

  await assert.rejects(locateBackend({ env }), { code: "BRIDGE_BACKEND_NOT_FOUND" });
  await assert.rejects(locateBackend({ env, allowSystemPython: "false" }), { code: "BRIDGE_BACKEND_NOT_FOUND" });
  await assert.rejects(locateBackend({ env, allowSystemPython: "false" }), { code: "BRIDGE_BACKEND_NOT_FOUND" });
  await assert.rejects(locateBackend({ env, allowSystemPython: "false" }), { code: "BRIDGE_BACKEND_NOT_FOUND" });
  assert.equal(await locateBackend({ env, allowSystemPython: true }), python);
  await assert.rejects(locateBackend({ env: {}, allowSystemPython: true }), { code: "BRIDGE_BACKEND_NOT_FOUND" });
  if (windows) {
    await writeFile(path.join(root, "python.cmd"), "exit 0\n");
    await assert.rejects(locateBackend({ env: { PATH: root, PATHEXT: ".CMD" }, allowSystemPython: true }),
      { code: "BRIDGE_BACKEND_NOT_FOUND" });
  }
});

test("a resolved packaged command at a path with spaces still goes through the handshake", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "adhara packaged "));
  t.after(() => rm(root, { recursive: true, force: true }));
  const binary = path.join(root, backendName);
  await copyFile(process.execPath, binary);
  const launcher = path.join(root, "packaged fixture.cjs");
  await writeFile(launcher, `
    require("node:readline").createInterface({ input: process.stdin }).on("line", (line) => {
      const { request_id, action } = JSON.parse(line);
      if (action !== "system.hello") process.exit(1);
      console.log(JSON.stringify({ kind: "response", protocol_version: "1.0", request_id,
        success: true, data: { supported_protocol_versions: ["1.0"] }, error: null }));
    });
  `);
  const command = await locateBackend({ appRoot: root, bundled: [backendName], env: {} });
  const backend = new Bridge({ command, args: [launcher] });
  try {
    await backend.start();
    assert.equal(backend.started, true);
  } finally {
    await backend.close();
  }
});
