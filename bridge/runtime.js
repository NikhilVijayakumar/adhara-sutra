import { constants } from "node:fs";
import { access, stat } from "node:fs/promises";
import { delimiter, extname, isAbsolute, resolve } from "node:path";

import { BridgeError } from "./error.js";

const windows = process.platform === "win32";

function envValue(env, key) {
  if (!windows || env[key] !== undefined) return env[key];
  const actual = Object.keys(env).find((name) => name.toUpperCase() === key);
  return actual === undefined ? undefined : env[actual];
}

async function executable(path) {
  if (windows && ![".exe", ".com"].includes(extname(path).toLowerCase())) return false;
  try {
    if (!(await stat(path)).isFile()) return false;
    if (!windows) await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/** Resolve a backend in Electron main before spawning or starting Python. */
export async function locateBackend({ appRoot, bundled = [], env = process.env, allowSystemPython = false } = {}) {
  const override = envValue(env, "ADHARA_PYTHON");
  if (override) {
    const path = resolve(override);
    if (await executable(path)) return path;
    throw new BridgeError("ADHARA_PYTHON must point to an executable file", {
      code: "BRIDGE_BACKEND_NOT_FOUND", details: { source: "override", path },
    });
  }

  for (const candidate of bundled) {
    if (!isAbsolute(candidate) && appRoot === undefined) {
      throw new TypeError("appRoot is required for relative bundled backend paths");
    }
    const path = isAbsolute(candidate) ? resolve(candidate) : resolve(appRoot, candidate);
    if (await executable(path)) return path;
  }

  if (allowSystemPython === true) {
    const extensions = (envValue(env, "PATHEXT") ?? ".EXE").toLowerCase().split(";");
    const names = windows
      ? extensions.filter((ext) => ext === ".exe" || ext === ".com").map((ext) => `python${ext}`)
      : ["python3", "python"];
    const directories = (envValue(env, "PATH") ?? "").split(delimiter).filter(isAbsolute);
    for (const directory of directories) {
      for (const name of names) {
        const path = resolve(directory, name);
        if (await executable(path)) return path;
      }
    }
  }

  throw new BridgeError("Backend executable unavailable. Bundle it or set ADHARA_PYTHON to its path", {
    code: "BRIDGE_BACKEND_NOT_FOUND", details: { source: "discovery", allowSystemPython },
  });
}
