import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const projectName = args.find((arg) => !arg.startsWith("--"));
const templateArg = args.find((arg) => arg.startsWith("--template="));
const templateName = templateArg ? templateArg.split("=")[1] : "base";
const preview = args.includes("--preview");

const allowedTemplates = new Set(["base", "cli", "knowledge", "governance", "simulation"]);

if (!projectName) {
  console.error("Usage: node bin/create-ops-project.mjs <project-name> [--template=base|cli|knowledge|governance|simulation] [--preview]");
  process.exit(1);
}

if (!allowedTemplates.has(templateName)) {
  console.error(`Unknown template: ${templateName}`);
  console.error(`Allowed templates: ${[...allowedTemplates].join(", ")}`);
  process.exit(1);
}

const target = path.resolve(process.cwd(), projectName);
const targetParent = path.dirname(target);
const targetBase = path.basename(target);
const stagingTarget = path.join(
  targetParent,
  `.${targetBase}.scaffold-${process.pid}-${Date.now()}`
);
const scaffoldRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const opsKitPath = path.resolve(scaffoldRoot, "../ops-kit");
const opsKitRelative = path.relative(target, opsKitPath).split(path.sep).join("/");
const opsKitDependency = fs.existsSync(path.join(opsKitPath, "package.json"))
  ? `file:${opsKitRelative}`
  : "^0.2.0";

if (fs.existsSync(target)) {
  console.error(`Target already exists: ${target}`);
  process.exit(1);
}

if (preview) {
  console.log(`Preview: ${target}`);
  console.log(`Template: ${templateName}`);
  console.log("No files written.");
  process.exit(0);
}

let scaffoldPromoted = false;

function cleanStagingTarget() {
  if (scaffoldPromoted) return;

  fs.rmSync(
    stagingTarget,
    {
      recursive: true,
      force: true
    }
  );
}

process.once(
  "exit",
  cleanStagingTarget
);

function write(file, content) {
  const fullPath = path.join(stagingTarget, file);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function render(content) {
  return content.replaceAll("{{PROJECT_NAME}}", projectName);
}

fs.mkdirSync(stagingTarget, { recursive: true });

for (const dir of [
  "scripts",
  "tests",
  "knowledge/checklists",
  "knowledge/playbooks",
  "operations/reports",
  "portfolio",
]) {
  fs.mkdirSync(path.join(stagingTarget, dir), { recursive: true });
}

const templateReadme = path.join(scaffoldRoot, "templates", templateName, "README.md");
const readmePath = fs.existsSync(templateReadme)
  ? templateReadme
  : path.join(scaffoldRoot, "templates/base/README.md");

const readme = fs.readFileSync(readmePath, "utf8");
const structure = fs.readFileSync(path.join(scaffoldRoot, "templates/base/PROJECT_STRUCTURE.md"), "utf8");

write("README.md", render(readme));
write("PROJECT_STRUCTURE.md", render(structure));

write(
  "scripts/status.mjs",
  `console.log("${projectName} Status");\nconsole.log("----------------");\nconsole.log("State: initialized");\n`
);

write(
  "scripts/docs.mjs",
  `import { walkMarkdown } from "@zacharyplace/ops-kit/docs";\n\nconst roots = ["knowledge", "operations", "portfolio"];\nconst docs = roots.flatMap((root) => walkMarkdown(root)).sort();\n\nconsole.log("${projectName} Docs");\nconsole.log("----------------");\nfor (const doc of docs) console.log("- " + doc);\n`
);

write(
  "tests/smoke.mjs",
  `import { execSync } from "node:child_process";\n\nexecSync("node scripts/status.mjs", { stdio: "pipe" });\nexecSync("node scripts/docs.mjs", { stdio: "pipe" });\n\nconsole.log("smoke passed");\n`
);

write("package.json", JSON.stringify({
  name: projectName,
  version: "0.1.0",
  type: "module",
  dependencies: {
    "@zacharyplace/ops-kit": opsKitDependency
  },
  scripts: {
    status: "node scripts/status.mjs",
    docs: "node scripts/docs.mjs",
    test: "node tests/smoke.mjs"
  }
}, null, 2) + "\n");

write("portfolio/README.md", `# ${projectName} Portfolio\n\nPortfolio-ready notes and case study material for this project.\n`);

write("operations/reports/release-v0.md", `# ${projectName} v0\n\nInitial project scaffold created.\n`);

const requiredFiles = [
  "README.md",
  "PROJECT_STRUCTURE.md",
  "package.json",
  "scripts/status.mjs",
  "scripts/docs.mjs",
  "tests/smoke.mjs"
];

for (const requiredFile of requiredFiles) {
  const requiredPath = path.join(
    stagingTarget,
    requiredFile
  );

  if (!fs.existsSync(requiredPath)) {
    throw new Error(
      `Generated scaffold is missing ${requiredFile}`
    );
  }
}

const generatedManifest = JSON.parse(
  fs.readFileSync(
    path.join(stagingTarget, "package.json"),
    "utf8"
  )
);

if (generatedManifest.name !== projectName) {
  throw new Error(
    "Generated package name does not match the requested project name."
  );
}

if (!generatedManifest.dependencies?.["@zacharyplace/ops-kit"]) {
  throw new Error(
    "Generated package is missing the Ops Kit dependency."
  );
}

fs.renameSync(
  stagingTarget,
  target
);

scaffoldPromoted = true;

process.removeListener(
  "exit",
  cleanStagingTarget
);

console.log(`Created ${target}`);
console.log(`Template: ${templateName}`);
