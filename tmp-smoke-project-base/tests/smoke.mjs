import { execSync } from "node:child_process";

execSync("node scripts/status.mjs", { stdio: "pipe" });
execSync("node scripts/docs.mjs", { stdio: "pipe" });

console.log("smoke passed");
