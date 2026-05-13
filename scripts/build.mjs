import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const srcDir = path.join(root, "src");
const distDir = path.join(root, "dist");
const extensionDir = path.join(distDir, "Packagr");

async function copyDir(source, target) {
  await fs.mkdir(target, { recursive: true });
  const entries = await fs.readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);

    if (entry.isDirectory()) {
      await copyDir(sourcePath, targetPath);
    } else {
      await fs.copyFile(sourcePath, targetPath);
    }
  }
}

async function main() {
  const cleanOnly = process.argv.includes("--clean");
  await fs.rm(distDir, { recursive: true, force: true });

  if (cleanOnly) {
    console.log("Cleaned dist/");
    return;
  }

  await copyDir(srcDir, extensionDir);
  console.log(`Built ${extensionDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
