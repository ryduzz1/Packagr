import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const buildScript = path.join(root, "scripts", "build.mjs");
const packagePath = path.join(root, "package.json");
const extensionDir = path.join(root, "dist", "Packagr");
const releaseDir = path.join(root, "release");
const signCmd = process.env.ZXP_SIGN_CMD || "/Users/ryder/Desktop/zxp-sign/ZXPSignCmd";
const certPath = process.env.ZXP_CERT || path.join(root, "certs", "Packagr.p12");
const password = process.env.ZXP_PASSWORD;
const tsaUrl = process.env.ZXP_TSA_URL;

async function assertFile(filePath, label) {
  try {
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) {
      throw new Error(`${label} is not a file: ${filePath}`);
    }
  } catch (error) {
    throw new Error(`Missing ${label}: ${filePath}`);
  }
}

async function main() {
  if (!password) {
    throw new Error("Missing ZXP_PASSWORD. Run with ZXP_PASSWORD=\"...\" npm run zxp.");
  }

  await assertFile(signCmd, "ZXPSignCmd");
  await assertFile(certPath, "P12 certificate");

  const packageJson = JSON.parse(await fs.readFile(packagePath, "utf8"));
  const version = packageJson.version || "0.0.0";
  const outputPath = path.join(releaseDir, `Packagr-${version}.zxp`);

  const build = spawnSync(process.execPath, [buildScript], {
    cwd: root,
    stdio: "inherit"
  });

  if (build.status !== 0) {
    process.exitCode = build.status || 1;
    return;
  }

  await fs.mkdir(releaseDir, { recursive: true });
  await fs.rm(outputPath, { force: true });

  const args = ["-sign", extensionDir, outputPath, certPath, password];
  if (tsaUrl) {
    args.push("-tsa", tsaUrl);
  }

  const signed = spawnSync(signCmd, args, {
    cwd: root,
    stdio: "inherit"
  });

  if (signed.status !== 0) {
    process.exitCode = signed.status || 1;
    return;
  }

  console.log(`Signed ${outputPath}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
