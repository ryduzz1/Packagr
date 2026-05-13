import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const buildScript = path.join(root, "scripts", "build.mjs");
const sourceDir = path.join(root, "dist", "Packagr");
const defaultExtensionsDir = path.join(os.homedir(), "Library", "Application Support", "Adobe", "CEP", "extensions");
const extensionsDir = process.env.CEP_EXTENSIONS_DIR || defaultExtensionsDir;
const targetDir = path.join(extensionsDir, "Packagr");
const afterEffectsDir = path.join(os.homedir(), "Library", "Application Support", "Adobe", "After Effects");
const startupScriptName = "PackagrStartup.jsx";

async function existingAfterEffectsVersions() {
  try {
    const entries = await fs.readdir(afterEffectsDir, { withFileTypes: true });
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    return [];
  }
}

async function installedAfterEffectsVersions() {
  let appFolders = [];
  try {
    appFolders = await fs.readdir("/Applications", { withFileTypes: true });
  } catch {
    return [];
  }

  const versions = new Set();
  for (const entry of appFolders) {
    if (!entry.isDirectory() || !entry.name.startsWith("Adobe After Effects")) {
      continue;
    }

    const appDir = path.join("/Applications", entry.name);
    let nestedApps = [];
    try {
      nestedApps = await fs.readdir(appDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const nested of nestedApps) {
      if (!nested.isDirectory() || !nested.name.endsWith(".app") || nested.name.includes("Render Engine")) {
        continue;
      }

      const plistPath = path.join(appDir, nested.name, "Contents", "Info.plist");
      const readVersion = spawnSync("/usr/bin/plutil", ["-extract", "CFBundleShortVersionString", "raw", "-o", "-", plistPath], {
        encoding: "utf8"
      });

      if (readVersion.status === 0 && readVersion.stdout) {
        const shortVersion = readVersion.stdout.trim().split(".").slice(0, 2).join(".");
        if (shortVersion) {
          versions.add(shortVersion);
        }
      }
    }
  }

  return Array.from(versions);
}

async function installStartupScript() {
  const startupSource = path.join(sourceDir, "startup", startupScriptName);

  try {
    await fs.access(startupSource);
  } catch {
    return;
  }

  const versionNames = Array.from(new Set([
    ...(await existingAfterEffectsVersions()),
    ...(await installedAfterEffectsVersions())
  ]));

  let installedCount = 0;
  for (const versionName of versionNames) {
    const startupDir = path.join(afterEffectsDir, versionName, "Scripts", "Startup");
    await fs.mkdir(startupDir, { recursive: true });
    await fs.copyFile(startupSource, path.join(startupDir, startupScriptName));
    installedCount += 1;
  }

  if (installedCount) {
    console.log(`Installed ${startupScriptName} into ${installedCount} After Effects Startup folder${installedCount === 1 ? "" : "s"}.`);
  } else {
    console.log("No After Effects installs found for startup script install.");
  }
}

async function main() {
  const build = spawnSync(process.execPath, [buildScript], {
    cwd: root,
    stdio: "inherit"
  });

  if (build.status !== 0) {
    process.exitCode = build.status || 1;
    return;
  }

  await fs.mkdir(extensionsDir, { recursive: true });
  await fs.rm(targetDir, { recursive: true, force: true });
  await fs.cp(sourceDir, targetDir, { recursive: true });
  await installStartupScript();

  console.log(`Installed ${targetDir}`);
  console.log("Restart After Effects, then open Window > Extensions > Packagr.");
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
