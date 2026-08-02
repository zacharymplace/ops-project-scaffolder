import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const templates = ["base", "cli", "knowledge", "governance", "simulation"];
const cliPath = path.resolve("bin/create-ops-project.mjs");

const previewTarget = `tmp-preview-project-${process.pid}`;
const preview = execFileSync("node", ["bin/create-ops-project.mjs", previewTarget, "--template=base", "--preview"], { encoding: "utf8" });

if (!preview.includes("No files written.")) throw new Error("Preview confirmation missing");
if (fs.existsSync(previewTarget)) throw new Error("Preview created a project directory");

const failureRoot =
  fs.mkdtempSync(
    path.join(
      os.tmpdir(),
      "ops-scaffold-failure-"
    )
  );

const failureProject =
  "transaction-failure-project";

const failureTarget =
  path.join(
    failureRoot,
    failureProject
  );

const structureTemplate =
  path.resolve(
    "templates/base/PROJECT_STRUCTURE.md"
  );

const structureContents =
  fs.readFileSync(
    structureTemplate
  );

try {
  fs.rmSync(
    structureTemplate
  );

  let failureObserved = false;

  try {
    execFileSync(
      "node",
      [
        cliPath,
        failureProject,
        "--template=base"
      ],
      {
        cwd: failureRoot,
        stdio: "pipe"
      }
    );
  } catch {
    failureObserved = true;
  }

  if (!failureObserved) {
    throw new Error(
      "Expected scaffold failure was not observed"
    );
  }

  if (fs.existsSync(failureTarget)) {
    throw new Error(
      "Failed scaffold left the requested destination behind"
    );
  }

  const stagingPrefix =
    `.${failureProject}.scaffold-`;

  const stagingDirectories =
    fs.readdirSync(
      failureRoot,
      {
        withFileTypes: true
      }
    ).filter(
      entry =>
        entry.isDirectory() &&
        entry.name.startsWith(
          stagingPrefix
        )
    );

  if (stagingDirectories.length !== 0) {
    throw new Error(
      `Failed scaffold left staging directories: ${stagingDirectories.map(entry => entry.name).join(", ")}`
    );
  }
} finally {
  fs.writeFileSync(
    structureTemplate,
    structureContents
  );

  fs.rmSync(
    failureRoot,
    {
      recursive: true,
      force: true
    }
  );
}

for (const template of templates) {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), `ops-scaffold-${template}-`));
  const projectName = `${template}-project`;
  const tmp = path.join(tmpRoot, projectName);

  try {
    execFileSync("node", [cliPath, projectName, `--template=${template}`], {
      cwd: tmpRoot,
      stdio: "pipe"
    });

    const manifest = JSON.parse(fs.readFileSync(path.join(tmp, "package.json"), "utf8"));
    const dependency = manifest.dependencies?.["@zacharyplace/ops-kit"];
    if (!dependency?.startsWith("file:")) {
      throw new Error(`Generated manifest missing local Ops Kit dependency: ${dependency}`);
    }

    execFileSync("npm", ["install"], { cwd: tmp, stdio: "pipe" });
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
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

console.log("scaffold smoke passed");
