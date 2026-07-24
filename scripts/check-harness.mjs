import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const required = [
  "AGENTS.md",
  "ARCHITECTURE.md",
  "docs/README.md",
  "docs/FRONTEND.md",
  "docs/RELIABILITY.md",
  "docs/SECURITY.md",
  "docs/QUALITY_SCORE.md",
  "docs/design-docs/index.md",
  "docs/design-docs/core-beliefs.md",
  "docs/product-specs/index.md",
  "docs/exec-plans/README.md",
  "docs/exec-plans/TEMPLATE.md",
  "docs/exec-plans/active/README.md",
  "docs/exec-plans/completed/README.md",
  "docs/exec-plans/tech-debt-tracker.md",
];

const failures = [];
const markdownFiles = required.filter((file) => file.endsWith(".md"));

for (const file of required) {
  if (!fs.existsSync(path.join(root, file))) failures.push(`${file}: required file is missing`);
}

const agentsPath = path.join(root, "AGENTS.md");
if (fs.existsSync(agentsPath)) {
  const lineCount = fs.readFileSync(agentsPath, "utf8").split(/\r?\n/).length;
  if (lineCount > 120) {
    failures.push(`AGENTS.md: ${lineCount} lines; keep it a map of at most 120 lines`);
  }
}

const today = new Date();
for (const file of markdownFiles) {
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute)) continue;
  const content = fs.readFileSync(absolute, "utf8");

  if (
    !file.includes("exec-plans/README.md") &&
    !file.endsWith("TEMPLATE.md") &&
    !file.endsWith("/active/README.md") &&
    !file.endsWith("/completed/README.md") &&
    file !== "AGENTS.md"
  ) {
    const match = content.match(/^Last verified: (\d{4}-\d{2}-\d{2})$/m);
    if (!match) {
      failures.push(`${file}: add a 'Last verified: YYYY-MM-DD' line`);
    } else {
      const verified = new Date(`${match[1]}T00:00:00Z`);
      const ageDays = Math.floor((today - verified) / 86_400_000);
      if (Number.isNaN(verified.valueOf()) || ageDays < -1) {
        failures.push(`${file}: Last verified date is invalid or in the future`);
      } else if (ageDays > 120) {
        failures.push(`${file}: documentation is stale (${ageDays} days since verification)`);
      }
    }
  }

  const linkPattern = /(?<!!)\[[^\]]+\]\(([^)]+)\)/g;
  for (const match of content.matchAll(linkPattern)) {
    const target = match[1].trim().split("#")[0];
    if (!target || /^(https?:|mailto:)/.test(target)) continue;
    const resolved = path.resolve(path.dirname(absolute), decodeURIComponent(target));
    if (!fs.existsSync(resolved)) failures.push(`${file}: broken link '${match[1]}'`);
  }
}

const activeDir = path.join(root, "docs/exec-plans/active");
if (fs.existsSync(activeDir)) {
  for (const entry of fs.readdirSync(activeDir)) {
    if (!entry.endsWith(".md") || entry === "README.md") continue;
    const plan = fs.readFileSync(path.join(activeDir, entry), "utf8");
    for (const heading of ["Status: active", "## Outcome", "## Plan", "## Verification", "## Progress log", "## Decision log"]) {
      if (!plan.includes(heading)) failures.push(`docs/exec-plans/active/${entry}: missing '${heading}'`);
    }
  }
}

if (failures.length) {
  console.error("Harness validation failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Harness validation passed (${required.length} required files).`);
