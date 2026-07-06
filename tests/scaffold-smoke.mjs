import fs from "node:fs";
import { execSync } from "node:child_process";

const templates = ["base", "cli", "knowledge", "governance", "simulation"];

for (const template of templates) {
  const tmp = `tmp-smoke-project-${template}`;

  fs.rmSync(tmp, { recursive: true, force: true });

  execSync(`node bin/create-ops-project.mjs ${tmp} --template=${template}`, { stdio: "pipe" });
  execSync("npm install", { cwd: tmp, stdio: "pipe" });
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

  const readme = fs.readFileSync(`${tmp}/README.md`, "utf8");
  if (!readme.includes(tmp)) throw new Error(`README did not render project name for ${template}`);

  const pkg = JSON.parse(fs.readFileSync(`${tmp}/package.json`, "utf8"));
  if (!pkg.dependencies?.["@zacharyplace/ops-kit"]) {
    throw new Error(`Missing ops-kit dependency for ${template}`);
  }

  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log("scaffold smoke passed");
