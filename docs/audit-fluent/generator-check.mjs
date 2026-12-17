// Run the existing typed generator in a temporary project and compare its output
// against the independent CSS transformation used in the consumption tests.
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { repo, read, skin } from "./audit-model.mjs"
import { model } from "./class-model.mjs"

const root = mkdtempSync(join(tmpdir(),"fluent-generator-"))
function run(...args) {
  return execFileSync(process.execPath, ["scripts/generate-theme.ts",...args], {cwd:root,encoding:"utf8"})
}
try {
  for (const dir of ["scripts","css","package.json"]) cpSync(join(repo,"theme",dir),join(root,dir),{recursive:true})
  symlinkSync(join(repo,"theme/node_modules"),join(root,"node_modules"),"dir")
  run("--check")
  const report = run("--report")
  const props = JSON.parse(report)
  assert.equal(Object.keys(props.aliases).length,467)
  assert.equal(Object.keys(props.semanticTokens).length,32)
  assert(!Object.keys(props.overrideTokens).some(k => /^\d+$/.test(k)))
  const input = read("theme/scripts/generate-theme.ts")
    .replace(skin, ".fluent")
    .replace("!/^(?:fallback|f)-/.test(name)", "!/^(?:(?:fallback|f)-|\\d+$)/.test(name)")
    .replace(/^  return rule\(.+data-typography.+$/m, [
      '  const inner = rule("  :where(.fluent) &", values).replace(/}\\n$/, "  }\\n");',
      '  return "@utility fluent-type-" + role + " {\\n" + inner + "}\\n";',
    ].join("\n"))
    .replace(/^  .@layer components .+$/m,'  textRules.join(""),')
  writeFileSync(join(root,"scripts/generate-theme.ts"),input)
  for (const kind of ["static","compact"]) {
    if (kind === "compact") writeFileSync(join(root,"scripts/fluent-tokens.ts"),
      read("theme/scripts/fluent-tokens.ts").replace("--nova-f-","--nova-"))
    run()
    run("--check")
    assert.equal(run("--report"),report)
    const actual = readFileSync(join(root,"css/fluent.generated.css"),"utf8")
    const inline = actual.split("@theme inline {")[1].split("}")[0]
    assert.equal(inline, read("theme/css/fluent.generated.css").split("@theme inline {")[1].split("}")[0])
    assert.equal(inline.match(/^  --/gm).length,53)
    assert.equal(actual,model(kind)["fluent.generated.css"],kind+" generator mismatch")
    console.log(kind,"matches CSS model, unchanged generator report, reproducible")
  }
} finally { rmSync(root,{recursive:true,force:true}) }
