import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildApp, stripModule, SCRIPT_FILES } from "../scripts/build-app.mjs";
import { loadBundle } from "../scripts/build-modes.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const out = mkdtempSync(join(tmpdir(), "agora-build-"));
const built = buildApp({ outDir: out });
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

test("stripModule: import sətirləri silinir, export sözü atılır", () => {
  const src = 'import { a } from "./x.js";\nexport const A = 1;\nexport function f() {}\nexport async function g() {}\nconst b = "export const";\n';
  const r = stripModule(src);
  assert.ok(!/^import /m.test(r));
  assert.ok(r.includes("const A = 1;"));
  assert.ok(r.includes("function f() {}"));
  assert.ok(r.includes("async function g() {}"));
  assert.ok(r.includes('const b = "export const";'));
});

test("index.html: artifact səhifə qaydaları", () => {
  const { html } = built;
  assert.ok(html.startsWith("<!DOCTYPE html>"));
  assert.match(html, /<title>Agora<\/title>\s*<meta name="claude:search" content="[^"]{80,600}">/);
  assert.match(html, /<meta name="viewport" content="width=device-width/);
  assert.ok(!html.includes("__BUNDLE_JSON__") && !html.includes("/*__SCRIPT__*/") && !html.includes("/*__STYLES__*/"));
  assert.ok(!html.includes("fakeSample"), "saxta Claude index.html-ə düşməməlidir");
  assert.ok(built.dev.includes("fakeSample"), "dev.html saxta Claude ilə olmalıdır");
  // Xarici yükləmələr yalnız Google Fonts
  const srcs = [...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => new URL(m[1]).host);
  for (const host of srcs) assert.ok(["fonts.googleapis.com", "fonts.gstatic.com"].includes(host), host);
  assert.ok(!/<script[^>]+src=/.test(html), "xarici skript olmamalıdır");
});

test("index.html: bundle JSON tamdır və < escape olunub", () => {
  const m = built.html.match(/<script type="application\/json" id="bundle">([\s\S]*?)<\/script>/);
  assert.ok(m);
  assert.ok(!m[1].includes("<"));
  assert.deepEqual(JSON.parse(m[1]), loadBundle());
});

test("skript: sintaksis düzgündür, import/export qalmayıb", () => {
  assert.doesNotThrow(() => new Function(built.script));
  assert.ok(!/^\s*(import|export)\s/m.test(built.script));
});

test("UI kodu HTML-i mətn kimi yazmır (innerHTML və s. yoxdur)", () => {
  for (const f of SCRIPT_FILES) {
    const code = readFileSync(join(ROOT, f), "utf8");
    assert.ok(!/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write\(/.test(code), f);
  }
});

test("UI-dakı hər id template-də var", () => {
  const tpl = readFileSync(join(ROOT, "src/ui/template.html"), "utf8");
  const app = readFileSync(join(ROOT, "src/ui/app.js"), "utf8");
  const ids = new Set([...app.matchAll(/\$\("([a-z0-9-]+)"\)/g)].map((m) => m[1]));
  const dynamic = new Set(["streaming", "prof-tip"]); // prof-tip: Profil panelinin içində yaradılır (mövqe paneldən hesablanır)
  for (const id of ids) if (!dynamic.has(id)) assert.ok(tpl.includes(`id="${id}"`), `template-də id="${id}" yoxdur`);
});
