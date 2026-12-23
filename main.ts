import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const output = process.env.MAKEFUN_OUTPUT_DIR || "/output";
for (const folder of ["game", "screenshots"]) {
  const source = join(import.meta.dirname, folder);
  const destination = join(output, folder);
  mkdirSync(destination, {recursive:true});
  if (existsSync(source)) cpSync(source, destination, {recursive:true});
}
try {
  const bytes = buildDossier(output, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 }
  });
  writeFileSync(join(output, "dossier.json"), bytes);
} catch (error) {
  if (!(error instanceof DossierError && error.message.includes("screenshots/ holds no image"))) throw error;
  console.warn("No screenshots yet. Skipping dossier.json.");
}
