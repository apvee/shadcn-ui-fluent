import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { installArchive, packageRevision, packArchive } from "./archive-install.mjs";
import { checkArchiveBrowser } from "./archive-browser.mjs";
import { checkProviderConsumer, consumerManifest, installProviderFixture } from "./provider-install.mjs";
import "./check-registry.mjs";

const root = join(import.meta.dirname, "..");
const revision = packageRevision(root);
const digest = async path => createHash("sha256").update(await readFile(path)).digest("hex");
const dir = await mkdtemp(join(await realpath(tmpdir()), "fluent-archive-"));
try {
  const archive = await packArchive(root, dir);
  const sums = [`${await digest(archive)}  validation/release/${basename(archive)}`];
  for (const file of ["registry.json", "theme.json", "theme-src-app.json"]) {
    sums.push(`${await digest(join(root, "dist/registry", file))}  registry/${file}`);
  }
  const registry = join(dir, "registry");
  await mkdir(registry);
  await installProviderFixture(registry);
  for (const manager of ["npm", "pnpm"]) {
    const app = join(dir, manager);
    await mkdir(app);
    await writeFile(join(app, "package.json"), JSON.stringify(consumerManifest(manager)));
    await installArchive(root, app, { archive, manager });
    await checkProviderConsumer(app);
    await checkArchiveBrowser(app);
    console.log(`Verified ${manager} offline install, isolated peers, CSS, ESM, SSR, types, popup, live theme and unmount.`);
    await rm(app, { recursive: true, force: true });
  }
  const evidence = join(root, "dist/validation/release");
  await mkdir(evidence, { recursive: true });
  if (revision !== packageRevision(root)) throw new Error("Package revision changed during verification");
  await copyFile(archive, join(evidence, basename(archive)));
  await writeFile(join(evidence, "revision.txt"), revision + "\n");
  await writeFile(join(evidence, "SHA256SUMS"), sums.join("\n") + "\n");
} finally {
  await rm(dir, { recursive: true, force: true });
}
