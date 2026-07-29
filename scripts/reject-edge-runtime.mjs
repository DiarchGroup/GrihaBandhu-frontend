import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const ROOTS = ["app", "features", "lib"];
const RUNTIME_EDGE = /export\s+const\s+runtime\s*=\s*["']edge["']/;

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === ".next") return [];
        return collectFiles(path);
      }
      return /\.(ts|tsx|js|jsx)$/.test(entry.name) ? [path] : [];
    }),
  );

  return files.flat();
}

const files = (await Promise.all(ROOTS.map(collectFiles))).flat();
const violations = [];

for (const file of files) {
  const source = await readFile(file, "utf8");
  if (RUNTIME_EDGE.test(source)) {
    violations.push(file);
  }
}

if (violations.length > 0) {
  console.error("Edge runtime is prohibited for this Node.js Cache Components app:");
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}
