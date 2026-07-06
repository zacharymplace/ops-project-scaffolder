import { walkMarkdown } from "@zacharyplace/ops-kit/docs";

const roots = ["knowledge", "operations", "portfolio"];
const docs = roots.flatMap((root) => walkMarkdown(root)).sort();

console.log("tmp-smoke-project-base Docs");
console.log("----------------");
for (const doc of docs) console.log("- " + doc);
