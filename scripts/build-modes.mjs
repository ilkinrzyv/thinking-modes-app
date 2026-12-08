#!/usr/bin/env node
// modes/*.md + modes/_common.md + modes/_index.json  →  dist/modes.bundle.json
//
// İstifadə:  npm run build:modes
// Kitabxana: import { loadBundle, validateBundle } from "./scripts/build-modes.mjs"
//
// Rejim faylı formatı:
//   ---
//   id: socratic
//   name.az: Sokratik          (nöqtəli açarlar iç-içə obyekt yaradır)
//   multiVoice: false          (true/false boolean olur)
//   ---
//   ## prompt   ... mətn ...
//   ## wrapUp   ... mətn ...
//   ## checks   - maddə
//
// Qeyd: "## " ilə başlayan sətir bölmə başlığıdır; prompt mətnində belə sətir olmamalıdır.

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const TIERS = ["quick", "default", "complex"];

function setPath(obj, dotted, value) {
  const keys = dotted.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof cur[keys[i]] !== "object" || cur[keys[i]] === null) cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

export function parseMarkdown(src) {
  const text = src.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error("Frontmatter tapılmadı (--- ... ---)");
  const meta = {};
  for (const line of m[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const i = line.indexOf(":");
    if (i < 0) throw new Error(`Frontmatter sətri düzgün deyil: ${line}`);
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val === "true") val = true;
    else if (val === "false") val = false;
    setPath(meta, key, val);
  }
  const sections = {};
  let cur = null;
  for (const line of m[2].split("\n")) {
    const h = line.match(/^## (\S+)\s*$/);
    if (h) {
      cur = h[1];
      sections[cur] = [];
    } else if (cur) {
      sections[cur].push(line);
    }
  }
  for (const k of Object.keys(sections)) sections[k] = sections[k].join("\n").trim();
  return { meta, sections };
}

function parseList(block = "") {
  return block
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("- "))
    .map((l) => l.slice(2).trim());
}

export function loadBundle(dir = join(ROOT, "modes")) {
  const index = JSON.parse(readFileSync(join(dir, "_index.json"), "utf8"));

  const commonParsed = parseMarkdown(readFileSync(join(dir, "_common.md"), "utf8"));
  const common = { ...commonParsed.meta };
  for (const [k, v] of Object.entries(commonParsed.sections)) setPath(common, k, v);

  const modes = {};
  for (const id of index.order) {
    const { meta, sections } = parseMarkdown(readFileSync(join(dir, `${id}.md`), "utf8"));
    if (meta.id !== id) throw new Error(`${id}.md: frontmatter id "${meta.id}" fayl adı ilə uyğun deyil`);
    modes[id] = {
      ...meta,
      prompt: sections.prompt ?? "",
      wrapUp: sections.wrapUp ?? "",
      checks: parseList(sections.checks),
    };
  }

  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"))
    .map((f) => f.slice(0, -3));
  const orphans = files.filter((f) => !index.order.includes(f));
  if (orphans.length) throw new Error(`_index.json-da olmayan rejim faylları: ${orphans.join(", ")}`);

  return { version: 1, categories: index.categories, order: index.order, common, modes };
}

export function validateBundle(bundle) {
  const errors = [];
  const need = (cond, msg) => {
    if (!cond) errors.push(msg);
  };
  const c = bundle.common ?? {};
  need(typeof c.preamble === "string" && c.preamble.length > 200, "common.preamble yoxdur və ya çox qısadır");
  for (const k of ["gentle", "standard", "hard"]) need(c.intensity?.[k], `common.intensity.${k} yoxdur`);
  for (const k of ["short", "normal", "long"]) need(c.length?.[k], `common.length.${k} yoxdur`);
  need(c.voiceFormat?.includes("<voice"), "common.voiceFormat yoxdur");
  need(c.wrapUpPreamble, "common.wrapUpPreamble yoxdur");
  need(c.wrapUpTail?.includes("<coach") && c.wrapUpTail.includes("<next>"), "common.wrapUpTail (<coach>, <next>) yoxdur");
  need(c.languages?.[c.defaultLanguage], "common.defaultLanguage languages içində deyil");

  const catIds = (bundle.categories ?? []).map((x) => x.id);
  const seen = new Set();
  for (const id of bundle.order ?? []) {
    const m = bundle.modes?.[id];
    const at = `[${id}]`;
    if (!m) {
      errors.push(`${at} rejim yoxdur`);
      continue;
    }
    need(!seen.has(id), `${at} təkrarlanır`);
    seen.add(id);
    need(m.id === id, `${at} id uyğun deyil`);
    need(catIds.includes(m.category), `${at} naməlum kateqoriya: ${m.category}`);
    for (const f of ["name", "tagline", "when", "gain", "inputLabel", "inputPlaceholder", "example"]) {
      need(typeof m[f]?.az === "string" && m[f].az.length > 0, `${at} ${f}.az yoxdur`);
    }
    need(typeof m.name?.en === "string" && m.name.en.length > 0, `${at} name.en yoxdur`);
    need(typeof m.multiVoice === "boolean", `${at} multiVoice true/false olmalıdır`);
    need(TIERS.includes(m.modelTier), `${at} modelTier ${TIERS.join("|")} olmalıdır`);
    need(m.prompt.length >= 200, `${at} prompt çox qısadır`);
    need(m.wrapUp.length >= 40, `${at} wrapUp çox qısadır`);
    need(Array.isArray(m.checks) && m.checks.length >= 3, `${at} ən az 3 check lazımdır`);
    need(m.example?.az?.length <= 120, `${at} example.az çox uzundur`);
    for (const f of ["when", "gain"]) need(!(m[f]?.az?.length > 70), `${at} ${f}.az çox uzundur (kartda ən çox 70 simvol)`);
    if (m.multiVoice) need(/Moderator/.test(m.prompt), `${at} çoxsəsli rejim promptunda Moderator yoxdur`);
  }
  return errors;
}

function main() {
  const bundle = loadBundle();
  const errors = validateBundle(bundle);
  if (errors.length) {
    console.error("Rejim doğrulaması uğursuz oldu:\n- " + errors.join("\n- "));
    process.exit(1);
  }
  const outDir = join(ROOT, "dist");
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, "modes.bundle.json");
  writeFileSync(out, JSON.stringify(bundle, null, 2) + "\n", "utf8");
  console.log(`OK: ${bundle.order.length} rejim → dist/modes.bundle.json`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
