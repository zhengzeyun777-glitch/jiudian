import { execFileSync, spawnSync } from "node:child_process";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const __dirname = dirname(fileURLToPath(import.meta.url));
const command = JSON.parse(
  execFileSync(
    "hermes",
    ["--print-runtime-command", "--module", "hermes_cli.main"],
    { encoding: "utf8" },
  ),
);
const result = spawnSync(
  command[0],
  [
    "-I",
    "-m",
    "unittest",
    "discover",
    "-s",
    __dirname,
    "-p",
    "test_*.py",
    "-v",
  ],
  {
    stdio: "inherit",
  },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
