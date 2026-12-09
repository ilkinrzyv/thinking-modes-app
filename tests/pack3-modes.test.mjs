// Paket 3: 8 yeni rejim və gizli qeyd (<secret>) mexanikası.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { loadBundle, validateBundle } from "../scripts/build-modes.mjs";
import { buildInstructions, buildWrapUpPrompt, createSession, currentStage, parseWrapUp, splitStage, trimForSend } from "../src/engine.js";

const bundle = loadBundle(fileURLToPath(new URL("../modes/", import.meta.url)));

const CATEGORY = {
  "formal-debate": "challenge",
  fermi: "inquiry",
  calibration: "inquiry",
  "ideological-turing": "philosophy",
  "ethics-lab": "philosophy",
  "war-game": "strategy",
  "scenario-planning": "strategy",
  negotiation: "practice",
};
const SECRET = ["calibration", "negotiation", "war-game"];

function fakeSample(replies = []) {
  const calls = [];
  const fn = async (input, opts) => {
    calls.push({ input: structuredClone(input), opts });
    return { text: replies.length ? replies.shift() : `cavab ${calls.length}`, truncated: false };
  };
  fn.calls = calls;
  return fn;
}

test("8 yeni rejim öz qruplarındadır və doğrulamadan keçir", () => {
  assert.deepEqual(validateBundle(bundle), []);
  for (const [id, cat] of Object.entries(CATEGORY)) {
    assert.ok(bundle.order.includes(id), `${id} order-da yoxdur`);
    assert.equal(bundle.modes[id].category, cat, id);
  }
});

test("gizli qeyd yalnız Danışıqlar, Rəqib oyunu və Kalibrləmədə; təlimata yalnız onlarda düşür", () => {
  assert.deepEqual(bundle.order.filter((id) => bundle.modes[id].secret).sort(), SECRET);
  for (const id of SECRET) {
    const t = buildInstructions(bundle, id);
    assert.match(t, /HIDDEN NOTES/);
    assert.match(t, /<secret>/);
    assert.match(bundle.modes[id].wrapUp, /[Rr]eveal the hidden notes/, `${id} wrapUp gizli qeydi açmalıdır`);
  }
  assert.doesNotMatch(buildInstructions(bundle, "formal-debate"), /<secret>/);
  assert.doesNotMatch(buildInstructions(bundle, "socratic"), /HIDDEN NOTES/);
});

test("splitStage: bağlı gizli qeyd ekranda görünmür, mətn və mərhələ qalır", () => {
  const r = splitStage('<secret>limit: 12%, BATNA: yeni namizəd</secret>\nBüdcə məhduddur, 5% təklif edirəm.\n<stage n="1"/>');
  assert.equal(r.text, "Büdcə məhduddur, 5% təklif edirəm.");
  assert.equal(r.stage, 1);
  assert.equal(splitStage("Adi mətn, a < b.").text, "Adi mətn, a < b.");
});

test("splitStage: axında bağlanmamış və yarımçıq gizli qeyd gizlənir", () => {
  assert.equal(splitStage("<secret>limit: 12", { streaming: true }).text, "");
  assert.equal(splitStage("Salam <secr", { streaming: true }).text, "Salam");
  assert.equal(splitStage("<secret>limit</secret>\nSalam <se", { streaming: true }).text, "Salam");
});

test("splitStage: bitmiş mətndə </secret> unudulubsa ilk boş sətrə qədər gizlənir", () => {
  assert.equal(splitStage("<secret>limit: 12%\nBATNA: yoxdur\n\nBüdcə məhduddur.").text, "Büdcə məhduddur.");
});

test("trimForSend: uzun söhbətdə atılan cavabdakı gizli qeyd birinci mesaja əlavə olunur", () => {
  const big = "x".repeat(400);
  const msgs = [
    { role: "user", content: "TƏLİMAT" },
    { role: "assistant", content: `<secret>limit: 12%</secret>\n${big}` },
    { role: "user", content: big },
    { role: "assistant", content: big },
    { role: "user", content: "son" },
  ];
  const { messages, trimmed } = trimForSend(msgs, 900);
  assert.equal(trimmed, true);
  assert.ok(!messages.slice(1).some((m) => m.content.includes("<secret>")), "atılan cavab qalmamalıdır");
  assert.match(messages[0].content, /hidden notes from the omitted turns[\s\S]*<secret>limit: 12%<\/secret>/);
  assert.equal(messages.at(-1).content, "son");
});

test("parseWrapUp: xülasədə gizli qeyd teqi atılır, məzmun qalır", () => {
  const { body } = parseWrapUp("Gizli hədd: <secret>12%</secret>. Sən 8%-də razılaşdın.");
  assert.equal(body, "Gizli hədd: 12%. Sən 8%-də razılaşdın.");
});

test("sessiya: gizli qeyd tarixçədə modelə qayıdır, mərhələ oxunur", async () => {
  const sample = fakeSample(['<secret>limit: 12%</secret>\nBüdcə məhduddur, 5%.\n<stage n="1"/>', 'Maraqlıdır. 7%.\n<stage n="3"/>']);
  const s = createSession({ bundle, modeId: "negotiation", topic: "Maaş artımı, 20% istəyirəm", sample });
  await s.start();
  await s.send("Bazar qiyməti 18-22% arasıdır.");
  const second = sample.calls[1].input;
  assert.equal(second[1].role, "assistant");
  assert.match(second[1].content, /<secret>limit: 12%<\/secret>/);
  assert.equal(currentStage(s.messages, bundle.modes.negotiation.stages.length), 3);
});

test("validateBundle: çoxsəsli rejimdə gizli qeydi və açılmayan wrapUp-ı tutur", () => {
  const broken = structuredClone(bundle);
  broken.modes["ethics-lab"].secret = true;
  broken.modes.negotiation.wrapUp = "Step out of the role and give feedback on the scene.";
  const errors = validateBundle(broken).join("\n");
  assert.match(errors, /\[ethics-lab\] çoxsəsli rejimdə gizli qeyd/);
  assert.match(errors, /\[negotiation\] gizli qeydli rejimin wrapUp-ı/);
});

test("əsas qaydalar promptlardadır", () => {
  const p = (id) => bundle.modes[id].prompt;
  assert.match(p("formal-debate"), /rule against your own side/);
  assert.match(p("calibration"), /Do not say whether it was right/);
  assert.match(p("fermi"), /Do not give the answer first/);
  assert.match(p("war-game"), /fraud, sabotage, defamation/);
  assert.match(p("negotiation"), /never cross the limit/);
  assert.match(p("ideological-turing"), /you do not write the case for them/);
  for (const r of ["Consequentialist", "Deontologist", "Virtue Ethicist", "Care Ethicist", "Moderator"]) assert.match(p("ethics-lab"), new RegExp(r));
  assert.match(buildWrapUpPrompt(bundle, "scenario-planning"), /<map>/);
});
