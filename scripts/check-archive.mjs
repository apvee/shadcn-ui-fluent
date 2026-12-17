import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { installArchive } from "./archive-install.mjs";

const dir = await mkdtemp(join(await realpath(tmpdir()), "fluent-archive-"));
try {
  await writeFile(join(dir, "package.json"), JSON.stringify({ private: true }));
  await installArchive(fileURLToPath(new URL("../", import.meta.url)), dir);
  console.log("Verified theme archive, installed contents and public CSS export.");
} finally {
  await rm(dir, { recursive: true, force: true });
}
