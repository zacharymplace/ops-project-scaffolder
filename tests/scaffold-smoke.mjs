import fs from "node:fs";
import { execSync } from "node:child_process";

const tmp = "tmp-smoke-project";

fs.rmSync(tmp, { recursive: true, force: true });

execSync(`node bin/create-ops-project.mjs ${tmp}`, { stdio: "pipe" });
execSync("npm test", { cwd: tmp, stdio: "pipe" });

for (const file of [
  `${tmp}/README.md`,
  `${tmp}/PROJECT_STRUCTURE.md`,
  `${tmp}/package.json`,
  `${tmp}/scripts/status.mjs`,
  `${tmp}/scripts/docs.mjs`,
  `${tmp}/tests/smoke.mjs`,
]) {
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
}

fs.rmSync(tmp, { recursive: true, force: true });

console.log("scaffold smoke passed");
