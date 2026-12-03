#!/usr/bin/env node
// Electron's bundled Node can run this entry too; no system Python required.
import { execFileSync, spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = dirname(fileURLToPath(import.meta.url));
try {
  const command = JSON.parse(
    execFileSync(
      process.env.BOXU_HERMES || "hermes",
      ["--print-runtime-command", "--module", "hermes_cli.main"],
      { encoding: "utf8", timeout: 15000 },
    ),
  );
  const result = spawnSync(
    command[0],
    [
      "-I",
      join(__dirname, "data/install.py").replace(
        "app.asar/",
        "app.asar.unpacked/",
      ),
      ...process.argv.slice(2),
    ],
    { stdio: "inherit" },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(
    "Boxu installer: Hermes runtime unavailable. Start the desktop and install Hermes Agent first. " +
      error.message,
  );
  process.exitCode = 1;
}
