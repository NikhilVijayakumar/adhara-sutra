/** Read-only integration checks against checkout paths. All product data is disposable. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Bridge, locateBackend } from "../bridge/index.js";

const framework = fileURLToPath(new URL("../src/", import.meta.url));
const pythonPath = process.platform === "win32" ? "Scripts/python.exe" : "bin/python";

function pyEnv(paths, variables) {
  return {
    ...process.env,
    PYTHONPATH: [framework, ...paths].join(delimiter),
    PYTHONDONTWRITEBYTECODE: "1",
    PYTHONIOENCODING: "utf-8",
    ...variables,
  };
}

function runJson(command, args, env, cwd) {
  return JSON.parse(execFileSync(command, args, { env, cwd, encoding: "utf-8", timeout: 15_000 }));
}

async function checkVyasa(root, temp) {
  const cli = join(root, "CLI");
  const data = join(temp, "vyasa data");
  const workspace = join(temp, "example workspace");
  await mkdir(data);
  await mkdir(workspace);
  await writeFile(join(data, "config.toml"), `[workspace]\nroots = [${JSON.stringify(workspace.replaceAll("\\", "/"))}]\n`);
  const command = await locateBackend({ appRoot: cli, bundled: [`venv/${pythonPath}`], env: {} });
  const env = pyEnv([join(cli, "src")], { VYASA_HOME: data, VYASA_CLI_HOME: "" });
  const bridge = new Bridge({ command, args: ["-m", "vyasa", "serve", "--persistent"], cwd: temp, env });
  try {
    await bridge.start();
    const call = bridge.commandHandler({
      version: { action: "backend.version" },
      workspaces: { action: "workspace.list" },
      project: { action: "project.get", payload: (input) => input },
    });
    for (const [id, operation] of [["version", "version"], ["workspaces", "workspaces"]]) {
      const legacy = runJson(command, ["-m", "vyasa", "query", operation], env, temp);
      assert.deepEqual(await call(id), legacy);
    }
    await assert.rejects(call("project", {}), { code: "ACTION_VALIDATION_FAILED" });
    await assert.rejects(call("scan.run"), { code: "BRIDGE_COMMAND_NOT_ALLOWED" });
  } finally {
    await bridge.close();
  }

  const absent = new Bridge({ command: join(data, "missing-python"), args: [] });
  await assert.rejects(absent.start(), { code: "BRIDGE_START_FAILED" });
  console.log("Vyasa: version and workspace results match the CLI; invalid payload and unavailable backend verified");
}

const chakraFixture = `
from contextlib import closing
import json
from pathlib import Path
import sys

from chakra_backend.adhara_app import create_application
from chakra_backend.cli import run
from conftest import Env

mode, data, *args = sys.argv[1:]
fixture = Env(Path(data))
with closing(fixture._db):
    if mode == "persistent":
        raise SystemExit(create_application(fixture.ctx).run(persistent=True))
    result, code = run(args, "{}", fixture.ctx)
    print(json.dumps(result))
    raise SystemExit(code)
`;

async function checkChakra(root, temp) {
  const backend = join(root, "backend");
  const command = await locateBackend({ appRoot: backend, bundled: [`.venv/${pythonPath}`], env: {} });
  const env = pyEnv([join(backend, "src"), join(backend, "tests")], {});
  const source = join(temp, "chakra pilot.py");
  await writeFile(source, chakraFixture, "utf-8");
  const bridge = new Bridge({ command, args: [source, "persistent", join(temp, "chakra persistent")], cwd: temp, env });
  try {
    await bridge.start();
    const call = bridge.commandHandler({
      version: { action: "meta.version" }, doctor: { action: "meta.doctor" }, status: { action: "sync.status" },
    });
    for (const [id, group, operation] of [["version", "meta", "version"], ["doctor", "meta", "doctor"], ["status", "sync", "status"]]) {
      const legacy = runJson(command, [source, "legacy", join(temp, `chakra ${id}`), group, operation], env, temp);
      assert.equal(legacy.ok, true);
      assert.equal(legacy.apiVersion, 3);
      assert.deepEqual(await call(id), legacy.data);
    }
    await assert.rejects(call("sync.run"), { code: "BRIDGE_COMMAND_NOT_ALLOWED" });
    await assert.rejects(bridge.request("meta.version", []), { code: "PROTOCOL_INVALID_MESSAGE" });
  } finally {
    await bridge.close();
  }
  console.log("Chakra: version, doctor and sync status match the legacy v3 envelope data; writes excluded from the UI route table");
}

const [vyasa, chakra] = process.argv.slice(2);
if (!vyasa || !chakra) {
  console.error("Usage: node scripts/check-cli-consumers.mjs VYASA_ROOT CHAKRA_ROOT");
  process.exitCode = 2;
} else {
  const temp = await mkdtemp(join(tmpdir(), "adhara consumer pilots "));
  try {
    await checkVyasa(resolve(vyasa), temp);
    await checkChakra(resolve(chakra), temp);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
