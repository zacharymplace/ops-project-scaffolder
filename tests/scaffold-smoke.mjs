import fs from "node:fs";
import { execFileSync } from "node:child_process";

const templates = ["base", "cli", "knowledge", "governance", "simulation"];

const previewTarget = `tmp-preview-project-${process.pid}`;
const preview = execFileSync("node", ["bin/create-ops-project.mjs", previewTarget, "--template=base", "--preview"], { encoding: "utf8" });

if (!preview.includes("No files written.")) throw new Error("Preview confirmation missing");
if (fs.existsSync(previewTarget)) throw new Error("Preview created a project directory");

for (const template of templates) {
  const tmp = `tmp-smoke-project-${template}-${process.pid}-${Date.now()}`;

  try {
    execFileSync("node", ["bin/create-ops-project.mjs", tmp, `--template=${template}`], { stdio: "pipe" });
    execFileSync("npm", ["install", "../../ops-kit"], { cwd: tmp, stdio: "pipe" });
    execFileSync("npm", ["test"], { cwd: tmp, stdio: "pipe" });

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

  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

console.log("scaffold smoke passed");
