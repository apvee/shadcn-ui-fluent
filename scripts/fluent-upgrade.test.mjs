import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { routes, verifyAliases, withInstalledTheme } from "./consumer-install.mjs";

for (const route of routes) {
  if (route !== "archive") {
    test(`shadcn installs the built registry JSON into ${route}`, async () => {
      await withInstalledTheme(route, "fresh", verifyAliases, { built: true });
    });
  }
  for (const origin of ["fresh", "v0.9.0"]) {
    test(`${route} from ${origin} has one effective set of aliases after repeated installation`, async () => {
      await withInstalledTheme(route, origin, async app => {
        await verifyAliases(app);
        const source = await readFile(app.entry, "utf8");
        await writeFile(app.entry, source + "\n@theme inline { --color-primary: #abcdef; }\n");
        await assert.rejects(verifyAliases(app), /color-primary/);
        await writeFile(app.entry, source + "\n@theme inline { --color-*: initial; }\n");
        await assert.rejects(verifyAliases(app), /Managed namespace reset/);
        await writeFile(app.entry, source);
        const file = route === "archive" ? join(dirname(app.resolvedTheme), "fluent.generated.css") : app.entry;
        const css = await readFile(file, "utf8");
        await writeFile(file, css.replace(/--color-primary:\s*var\(--primary\);/, ""));
        await assert.rejects(verifyAliases(app), /color-primary/);
      });
    });
  }
}
