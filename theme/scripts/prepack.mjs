import { copyFileSync, rmSync } from "node:fs";

// Never ship stale compiler output or an independently maintained guide.
rmSync(new URL("../dist/", import.meta.url), { recursive: true, force: true });
copyFileSync(new URL("../../README.md", import.meta.url), new URL("../README.md", import.meta.url));
