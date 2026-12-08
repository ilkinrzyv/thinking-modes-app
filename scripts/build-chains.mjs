#!/usr/bin/env node
// chains/chains.json + modes/*  →  dist/chains.json  (doğrulamadan sonra)
//
// İstifadə:  npm run build:chains
// Kitabxana: import { loadChains } from "./scripts/build-chains.mjs"

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadBundle, validateBundle } from "./build-modes.mjs";
import { validateChains } from "../src/chain.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");

export function loadChains(file = join(ROOT, "chains", "chains.json")) {
  return JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, ""));
}

function main() {
  const bundle = loadBundle();
  const modeErrors = validateBundle(bundle);
  const chains = loadChains();
  const errors = [...modeErrors, ...validateChains(bundle, chains)];
  if (errors.length) {
    console.error("Doğrulama uğursuz oldu:\n- " + errors.join("\n- "));
    process.exit(1);
  }
  const outDir = join(ROOT, "dist");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "chains.json"), JSON.stringify(chains, null, 2) + "\n", "utf8");
  console.log(`OK: ${chains.chains.length} zəncir → dist/chains.json`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
