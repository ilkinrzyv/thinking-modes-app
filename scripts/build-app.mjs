#!/usr/bin/env node
// modes/ + chains/ + src/engine.js + src/chain.js + src/stats.js + src/richtext.js + src/ui/*  →  dist/index.html (artifact, tək fayl)
//                                                      →  dist/dev.html   (saxta Claude ilə lokal sınaq; yayımlanmır)
//
// İstifadə:  npm run build
// Kitabxana: import { buildApp, stripModule } from "./scripts/build-app.mjs"

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadBundle, validateBundle } from "./build-modes.mjs";
import { loadChains } from "./build-chains.mjs";
import { validateChains } from "../src/chain.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

// Skript faylları bir IIFE-yə birləşdirilir: import sətirləri silinir, export sözü atılır.
export const SCRIPT_FILES = ["src/engine.js", "src/chain.js", "src/stats.js", "src/richtext.js", "src/ui/app.js"];

export function stripModule(code) {
  return code
    .replace(/^import\s[^;]*;[ \t]*\r?\n?/gm, "")
    .replace(/^export\s+(?=(?:async\s+)?(?:const|let|function|class)\b)/gm, "");
}

export function buildScript() {
  const body = SCRIPT_FILES.map((f) => `// ---- ${f}\n${stripModule(read(f))}`).join("\n");
  const script = `(() => {\n"use strict";\n${body}\n})();`;
  if (/<\/script/i.test(script) || /<!--/.test(script)) throw new Error("Skriptdə </script və ya <!-- var: inline etmək olmaz");
  return script;
}

export function buildApp({ outDir = join(ROOT, "dist") } = {}) {
  const bundle = loadBundle();
  const errors = validateBundle(bundle);
  if (errors.length) throw new Error("Rejim doğrulaması uğursuz oldu:\n- " + errors.join("\n- "));
  const json = JSON.stringify(bundle).replace(/</g, "\\u003c");
  const chains = loadChains();
  const chainErrors = validateChains(bundle, chains);
  if (chainErrors.length) throw new Error("Zəncir doğrulaması uğursuz oldu:\n- " + chainErrors.join("\n- "));
  const chainsJson = JSON.stringify(chains).replace(/</g, "\\u003c");
  const script = buildScript();
  const tpl = read("src/ui/template.html");
  for (const mark of ["/*__STYLES__*/", "__BUNDLE_JSON__", "__CHAINS_JSON__", "/*__SCRIPT__*/", "<!--__DEV__-->"]) {
    if (!tpl.includes(mark)) throw new Error(`template.html-də ${mark} yoxdur`);
  }
  // Funksiya ilə əvəzləmə: mətndəki $ işarələri xüsusi məna daşımasın
  const fill = (dev) =>
    tpl
      .replace("/*__STYLES__*/", () => read("src/ui/styles.css"))
      .replace("__BUNDLE_JSON__", () => json)
      .replace("__CHAINS_JSON__", () => chainsJson)
      .replace("/*__SCRIPT__*/", () => script)
      .replace("<!--__DEV__-->", () => dev);
  const html = fill("");
  const dev = fill(`<script>\n${read("scripts/dev-fake-claude.js")}\n</script>`);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), html, "utf8");
  writeFileSync(join(outDir, "dev.html"), dev, "utf8");
  return { html, dev, script, bundle, chains };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { html } = buildApp();
    console.log(`OK: dist/index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB), dist/dev.html`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
