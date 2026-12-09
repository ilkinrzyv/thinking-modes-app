// 7 yeni rejim üçün testlər. Kateqoriya id-ləri repoya görə dəyişə bilər: yalnız CATEGORY xəritəsini düzəlt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { loadBundle, validateBundle } from "../scripts/build-modes.mjs";
import { buildInstructions, buildWrapUpPrompt } from "../src/engine.js";

const bundle = loadBundle(fileURLToPath(new URL("../modes/", import.meta.url)));

const CATEGORY = {
  "hard-conversation": "practice",
  interviewer: "practice",
  "defense-committee": "practice",
  "belief-update": "inquiry",
  judge: "challenge",
  mentor: "self",
  "future-self": "self",
};
const NEW = Object.keys(CATEGORY);

test("7 yeni rejim bundle-da var və doğrulamadan keçir", () => {
  assert.deepEqual(validateBundle(bundle), []);
  for (const id of NEW) {
    assert.ok(bundle.modes[id], `${id} yoxdur`);
    assert.equal(bundle.modes[id].category, CATEGORY[id], `${id} kateqoriyası`);
    assert.ok(bundle.order.includes(id));
  }
});

test("when/gain sahələri və qısa nümunə var", () => {
  for (const id of NEW) {
    const m = bundle.modes[id];
    assert.ok(m.when?.az?.length > 10, `${id} when.az`);
    assert.ok(m.gain?.az?.length > 10, `${id} gain.az`);
    assert.ok(m.example.az.length <= 120, `${id} example.az`);
  }
});

test("çoxsəsli yalnız müdafiə komissiyasıdır; modelTier uyğundur", () => {
  assert.equal(bundle.modes["defense-committee"].multiVoice, true);
  for (const id of NEW.filter((x) => x !== "defense-committee")) assert.equal(bundle.modes[id].multiVoice, false, id);
  for (const id of ["judge", "defense-committee", "belief-update"]) assert.equal(bundle.modes[id].modelTier, "complex", id);
  for (const id of ["hard-conversation", "interviewer", "mentor", "future-self"]) assert.equal(bundle.modes[id].modelTier, "default", id);
});

test("təlimat yığılır; voice formatı yalnız çoxsəsli rejimdə", () => {
  for (const id of NEW) {
    const t = buildInstructions(bundle, id, { intensity: "hard", length: "normal", language: "az" });
    assert.ok(t.includes(bundle.modes[id].prompt), id);
    assert.equal(t.includes("VOICE FORMAT"), id === "defense-committee", id);
    assert.ok(buildWrapUpPrompt(bundle, id).includes(bundle.modes[id].wrapUp), id);
  }
});

test("simulyatorlarda çıxış və təhlükəsizlik qaydaları", () => {
  const p = (id) => bundle.modes[id].prompt;
  assert.match(p("hard-conversation"), /\(coach\)/);
  assert.match(p("hard-conversation"), /abuse|danger/i);
  assert.match(p("hard-conversation"), /Do not play a real, named public figure/);
  assert.match(p("interviewer"), /\(rəy\)/);
  assert.match(p("interviewer"), /never claim to/);
  assert.match(p("judge"), /abuse|danger/i);
  assert.match(p("judge"), /other side/i);
  assert.match(p("judge"), /not legal advice/i);
  assert.match(p("mentor"), /never invent a personal history/);
  assert.match(p("mentor"), /below 7|1 to 10/);
  assert.match(p("future-self"), /Never invent events/);
  assert.match(p("future-self"), /not a forecast|never predict/i);
  assert.match(p("future-self"), /distress/);
});

test("belief-update: nümunə hesabı düzgündür (30% x4 → 63%)", () => {
  const odds = 0.3 / 0.7;
  const post = (odds * 4) / (1 + odds * 4);
  assert.equal(Math.round(post * 100), 63);
  assert.match(bundle.modes["belief-update"].prompt, /30% gives odds 3:7/);
  assert.match(bundle.modes["belief-update"].prompt, /about 63%/);
});

test("müdafiə komissiyası: Moderator və üç üzv rolu", () => {
  const p = bundle.modes["defense-committee"].prompt;
  for (const w of ["Moderator", "Methodologist", "Domain Expert", "Skeptic"]) assert.ok(p.includes(w), w);
  assert.match(p, /replace the general length setting/);
});

test("Amansız rəqabət: ayrıca Strategiya bölməsi, sərt xətt, qeyd və kilidli ton", () => {
  const m = bundle.modes["ruthless-competition"];
  assert.ok(m, "ruthless-competition yoxdur");
  assert.equal(m.category, "strategy");
  assert.deepEqual(bundle.order.filter((id) => bundle.modes[id].category === "strategy"), ["ruthless-competition", "war-game", "scenario-planning"]);
  assert.equal(m.multiVoice, false);
  assert.match(m.prompt, /HARD LINE/);
  assert.match(m.prompt, /deceiving, coercing, blackmailing/);
  assert.match(m.prompt, /close personal relationship/);
  assert.ok(m.notice?.az?.length > 20, "notice.az");
  assert.ok(m.noticeShort?.az, "noticeShort.az");
  assert.equal(m.badge?.az, "Sərt rejim");
  assert.equal(m.fixed?.intensity, "hard");
  // Kilidli ton: istifadəçi "gentle" seçsə də təlimata həmişə hard gedir
  const t = buildInstructions(bundle, "ruthless-competition", { intensity: "gentle" });
  assert.ok(t.includes(bundle.common.intensity.hard));
  assert.ok(!t.includes(bundle.common.intensity.gentle));
  // Başqa rejimlərdə istifadəçi tonu qalır
  assert.ok(buildInstructions(bundle, "socratic", { intensity: "gentle" }).includes(bundle.common.intensity.gentle));
});
