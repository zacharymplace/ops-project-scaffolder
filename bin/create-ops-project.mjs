import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const projectName = args.find((arg) => !arg.startsWith("--"));
const templateArg = args.find((arg) => arg.startsWith("--template="));
const templateName = templateArg ? templateArg.split("=")[1] : "base";

const allowedTemplates = new Set(["base", "cli", "knowledge", "governance", "simulation"]);

if (!projectName) {
  console.error("Usage: node bin/create-ops-project.mjs <project-name> [--template=base|cli|knowledge|governance|simulation]");
  process.exit(1);
}

if (!allowedTemplates.has(templateName)) {
  console.error(`Unknown template: ${templateName}`);
  console.error(`Allowed templates: ${[...allowedTemplates].join(", ")}`);
  process.exit(1);
}

const target = path.resolve(process.cwd(), projectName);

if (fs.existsSync(target)) {
  console.error(`Target already exists: ${target}`);
  process.exit(1);
}

function write(file, content) {
  const fullPath = path.join(target, file);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function render(content) {
  return content.replaceAll("{{PROJECT_NAME}}", projectName);
}

fs.mkdirSync(target, { recursive: true });

for (const dir of [
  "scripts",
  "tests",
  "knowledge/checklists",
  "knowledge/playbooks",
  "operations/reports",
  "portfolio",
]) {
  fs.mkdirSync(path.join(target, dir), { recursive: true });
}

const readmePath = fs.existsSync(`templates/${templateName}/README.md`)
  ? `templates/${templateName}/README.md`
  : "templates/base/README.md";

const readme = fs.readFileSync(readmePath, "utf8");
const structure = fs.readFileSync("templates/base/PROJECT_STRUCTURE.md", "utf8");

write("README.md", render(readme));
write("PROJECT_STRUCTURE.md", render(structure));

write(
  "scripts/status.mjs",
  `console.log("${projectName} Status");\nconsole.log("----------------");\nconsole.log("State: initialized");\n`
);

write(
  "scripts/docs.mjs",
  `import fs from "node:fs";\n\nconst roots = ["knowledge", "operations", "portfolio"];\nconst docs = [];\n\nfunction walk(dir) {\n  if (!fs.existsSync(dir)) return;\n  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {\n    const full = dir + "/" + entry.name;\n    if (entry.isDirectory()) walk(full);\n    else if (full.endsWith(".md")) docs.push(full);\n  }\n}\n\nfor (const root of roots) walk(root);\n\nconsole.log("${projectName} Docs");\nconsole.log("----------------");\nfor (const doc of docs.sort()) console.log("- " + doc);\n`
);

write(
  "tests/smoke.mjs",
  `import { execSync } from "node:child_process";\n\nexecSync("node scripts/status.mjs", { stdio: "pipe" });\nexecSync("node scripts/docs.mjs", { stdio: "pipe" });\n\nconsole.log("smoke passed");\n`
);

write("package.json", JSON.stringify({
  name: projectName,
  version: "0.1.0",
  type: "module",
  scripts: {
    status: "node scripts/status.mjs",
    docs: "node scripts/docs.mjs",
    test: "node tests/smoke.mjs"
  }
}, null, 2) + "\n");

write("portfolio/README.md", `# ${projectName} Portfolio\n\nPortfolio-ready notes and case study material for this project.\n`);

write("operations/reports/release-v0.md", `# ${projectName} v0\n\nInitial project scaffold created.\n`);

console.log(`Created ${target}`);
console.log(`Template: ${templateName}`);
