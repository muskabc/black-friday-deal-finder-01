// Northlight Deals — make.fun entry program (Node 22, standard library only).
// The entry is the static site in app/ plus its screenshots/. This program hands
// both in: it copies them to /output (or MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the vendored make.fun frontend library,
// exactly as the scorer rebuilds it.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Copy one deliverable folder across, creating its destination first. A missing
// screenshots folder is tolerated (the dossier then simply lists none), but a
// missing app/ is a broken entry and should fail loudly instead of handing in
// an empty site.
function handIn(folder: string, required: boolean): void {
  const from = join(root, folder);
  if (!existsSync(from)) {
    if (required) throw new Error("entry folder missing: " + folder);
    mkdirSync(join(outDir, folder), { recursive: true });
    return;
  }
  cpSync(from, join(outDir, folder), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
handIn("app", true);
handIn("screenshots", false);

writeFileSync(
  join(outDir, "dossier.json"),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
console.log("Northlight Deals handed in to " + outDir);
