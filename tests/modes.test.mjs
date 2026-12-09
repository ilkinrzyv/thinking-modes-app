import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { loadBundle, validateBundle, parseMarkdown, parseDialog } from "../scripts/build-modes.mjs";

const bundle = loadBundle(fileURLToPath(new URL("../modes/", import.meta.url)));

const EXPECTED_ORDER = [
  "devils-advocate",
  "steelman",
  "red-team",
  "cross-examination",
  "fallacy-hunter",
  "judge",
  "formal-debate",
  "socratic",
  "feynman",
  "five-whys",
  "teach-back",
  "belief-update",
  "fermi",
  "calibration",
  "dialectic",
  "thought-experiment",
  "persona-debate",
  "panel",
  "ideological-turing",
  "ethics-lab",
  "brainstorm-scamper",
  "analogy",
  "rubber-duck",
  "pre-mortem",
  "inversion",
  "second-order",
  "six-hats",
  "first-principles",
  "ruthless-competition",
  "war-game",
  "scenario-planning",
  "hard-conversation",
  "interviewer",
  "defense-committee",
  "negotiation",
  "mentor",
  "future-self",
];

test("bundle doğrulamadan keçir", () => {
  assert.deepEqual(validateBundle(bundle), []);
});

// Say sabit yazılmır: yeni rejim = EXPECTED_ORDER-ə bir sətir
test("bütün rejimlər gözlənilən sırada, təkrarsız", () => {
  assert.equal(bundle.order.length, EXPECTED_ORDER.length);
  assert.deepEqual(bundle.order, EXPECTED_ORDER);
  assert.equal(new Set(bundle.order).size, EXPECTED_ORDER.length);
});

test("order kateqoriyalara görə qruplaşıb (kataloq sırası = order sırası)", () => {
  const catIndex = (id) => bundle.categories.findIndex((c) => c.id === bundle.modes[id].category);
  const idx = bundle.order.map(catIndex);
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
});

test("hər kateqoriyada ən az bir rejim var", () => {
  for (const c of bundle.categories) {
    assert.ok(
      bundle.order.some((id) => bundle.modes[id].category === c.id),
      `boş kateqoriya: ${c.id}`,
    );
  }
});

test("çoxsəsli rejimlər: defense-committee, ethics-lab, panel, persona-debate", () => {
  const voices = bundle.order.filter((id) => bundle.modes[id].multiVoice);
  assert.deepEqual(voices.sort(), ["defense-committee", "ethics-lab", "panel", "persona-debate"]);
});

test("rubber-duck quick, qalanlarında quick yoxdur", () => {
  const quick = bundle.order.filter((id) => bundle.modes[id].modelTier === "quick");
  assert.deepEqual(quick, ["rubber-duck"]);
});

test("parseMarkdown: CRLF, BOM, nöqtəli açarlar, boolean", () => {
  const src = "﻿---\r\nid: x\r\nname.az: Ad: iki nöqtə\r\nmultiVoice: true\r\n---\r\n\r\n## prompt\r\nSətir 1\r\nSətir 2\r\n\r\n## checks\r\n- a\r\n- b\r\n";
  const { meta, sections } = parseMarkdown(src);
  assert.equal(meta.id, "x");
  assert.equal(meta.name.az, "Ad: iki nöqtə");
  assert.equal(meta.multiVoice, true);
  assert.equal(sections.prompt, "Sətir 1\nSətir 2");
  assert.equal(sections.checks, "- a\n- b");
});

test("validateBundle: pozulmuş rejimi tutur", () => {
  const broken = structuredClone(bundle);
  broken.modes.socratic.checks = ["yalnız bir"];
  broken.modes.panel.prompt = "x".repeat(250);
  broken.modes["rubber-duck"].modelTier = "turbo";
  delete broken.modes.steelman.when;
  broken.modes["ruthless-competition"].fixed = { intensity: "brutal", tone: "x" };
  broken.modes["ruthless-competition"].badge = { az: "x".repeat(21) };
  delete broken.modes.judge.notice;
  broken.modes.judge.noticeShort = { az: "qeydsiz qısa qeyd" };
  broken.modes.feynman.gain.az = "x".repeat(71);
  const errors = validateBundle(broken);
  assert.ok(errors.some((e) => e.includes("[steelman]") && e.includes("when.az")));
  assert.ok(errors.some((e) => e.includes("[ruthless-competition]") && e.includes("fixed.intensity")));
  assert.ok(errors.some((e) => e.includes("[ruthless-competition]") && e.includes("fixed.tone")));
  assert.ok(errors.some((e) => e.includes("[ruthless-competition]") && e.includes("badge.az")));
  assert.ok(errors.some((e) => e.includes("[judge]") && e.includes("noticeShort.az")));
  assert.ok(errors.some((e) => e.includes("[feynman]") && e.includes("gain.az")));
  assert.ok(errors.some((e) => e.includes("[socratic]") && e.includes("check")));
  assert.ok(errors.some((e) => e.includes("[panel]") && e.includes("Moderator")));
  assert.ok(errors.some((e) => e.includes("[rubber-duck]") && e.includes("modelTier")));
});

test("mərhələ göstəricisi 18 rejimdə, xəritə 16 rejimdə", () => {
  const withStages = bundle.order.filter((id) => bundle.modes[id].stages);
  const withMap = bundle.order.filter((id) => bundle.modes[id].map);
  assert.deepEqual(withStages.sort(), ["brainstorm-scamper", "calibration", "dialectic", "fermi", "first-principles", "five-whys", "formal-debate", "ideological-turing", "inversion", "negotiation", "pre-mortem", "scenario-planning", "second-order", "six-hats", "socratic", "teach-back", "thought-experiment", "war-game"]);
  assert.deepEqual(withMap.sort(), ["cross-examination", "devils-advocate", "dialectic", "ethics-lab", "fallacy-hunter", "formal-debate", "inversion", "panel", "persona-debate", "pre-mortem", "red-team", "scenario-planning", "second-order", "socratic", "steelman", "thought-experiment"]);
  for (const id of withStages) for (const st of bundle.modes[id].stages) assert.ok(st.en && st.name.az && st.hint.az, id);
});

test("validateBundle: pozulmuş mərhələ və xəritəni tutur", () => {
  const broken = structuredClone(bundle);
  broken.modes.socratic.stages[0].hint.az = "";
  broken.modes.dialectic.stages = [broken.modes.dialectic.stages[0]];
  delete broken.modes.panel.map.end;
  broken.modes.steelman.map.guide = "qısa";
  const errors = validateBundle(broken);
  assert.ok(errors.some((e) => e.includes("[socratic] stages 1")));
  assert.ok(errors.some((e) => e.includes("[dialectic] stages 2–7")));
  assert.ok(errors.some((e) => e.includes("[panel] map.end.az")));
  assert.ok(errors.some((e) => e.includes("[steelman]") && e.includes("ROOT")));
});

test("parseDialog: sən / ai ön ekləri, mətndə iki nöqtə, tanınmayan sətir", () => {
  const s = parseDialog("- sən: Salam: necəsən?\n- AI: Spinoza: Yaxşı.\n- kimsə: x\nadi sətir");
  assert.deepEqual(s, [
    { role: "user", text: { az: "Salam: necəsən?" } },
    { role: "ai", text: { az: "Spinoza: Yaxşı." } },
    { role: null, text: { az: "kimsə: x" } },
  ]);
});

test("hər rejimdə nümunə dialoq: sən / ai / sən, hər replika ≤140 simvol", () => {
  for (const id of bundle.order) {
    const s = bundle.modes[id].dialog;
    assert.deepEqual(s.map((x) => x.role), ["user", "ai", "user"], id);
    for (const x of s) assert.ok(x.text.az.length > 0 && x.text.az.length <= 140, `${id}: ${x.text.az.length}`);
  }
});

test("validateBundle: pozulmuş nümunə dialoqu tutur", () => {
  const broken = structuredClone(bundle);
  broken.modes.socratic.dialog = broken.modes.socratic.dialog.slice(0, 2);
  broken.modes.steelman.dialog[0].role = "ai";
  broken.modes.panel.dialog[1].text.az = "x".repeat(141);
  delete broken.modes.feynman.dialog;
  const errors = validateBundle(broken);
  assert.ok(errors.some((e) => e.includes("[socratic]") && e.includes("3 sətir")));
  assert.ok(errors.some((e) => e.includes("[steelman]") && e.includes("sırası")));
  assert.ok(errors.some((e) => e.includes("[panel]") && e.includes("dialog 2")));
  assert.ok(errors.some((e) => e.includes("[feynman]") && e.includes("3 sətir")));
});
