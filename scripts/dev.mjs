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

async function syncOnce() {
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
  console.log(`Synced ${targetDir}`);
}

async function main() {
  await syncOnce();

  if (!process.argv.includes("--watch")) {
    console.log("Run `npm run dev -- --watch` to rebuild on file changes.");
    return;
  }

  console.log("Watching src/ for CEP panel changes. Reload the extension panel in After Effects after each sync.");
  fs.watch(path.join(root, "src"), { recursive: true }, async () => {
    try {
      await syncOnce();
    } catch (error) {
      console.error(error.message || error);
    }
  });
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
