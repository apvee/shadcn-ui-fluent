import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { installArchive, packArchive } from "./archive-install.mjs";
import { checkProviderConsumer, installProviderFixture } from "./provider-install.mjs";
import "./check-registry.mjs";

const root = join(import.meta.dirname, "..");
const { packageManager } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root });
const digest = async path => createHash("sha256").update(await readFile(path)).digest("hex");
const dir = await mkdtemp(join(await realpath(tmpdir()), "fluent-archive-"));
try {
  const archive = await packArchive(root, dir);
  const sums = [`${await digest(archive)}  validation/release/${basename(archive)}`];
  for (const file of ["registry.json", "theme.json", "theme-src-app.json"]) {
    sums.push(`${await digest(join(root, "dist/registry", file))}  registry/${file}`);
  }
  await installProviderFixture(dir);
  for (const manager of ["npm", "pnpm"]) {
    const app = join(dir, manager);
    await mkdir(app);
    await writeFile(join(app, "package.json"), JSON.stringify({ private: true, packageManager }));
    await installArchive(root, app, { archive, manager });
    await checkProviderConsumer(app);
    console.log(`Verified ${manager} offline install, package files, CSS, ESM, SSR and provider types.`);
  }
  const evidence = join(root, "dist/validation/release");
  await mkdir(evidence, { recursive: true });
  await copyFile(archive, join(evidence, basename(archive)));
  await writeFile(join(evidence, "revision.txt"), revision);
  await writeFile(join(evidence, "SHA256SUMS"), sums.join("\n") + "\n");
} finally {
  await rm(dir, { recursive: true, force: true });
}
