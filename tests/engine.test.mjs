import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { loadBundle } from "../scripts/build-modes.mjs";
import {
  buildInstructions,
  buildFirstMessage,
  buildWrapUpPrompt,
  trimForSend,
  parseVoices,
  classifyError,
  createSession,
  restoreSession,
  listModes,
  modesByCategory,
  MODELS,
  DEFAULT_MODEL,
  EFFORTS,
  parseWrapUp,
  compactData,
  splitStage,
  currentStage,
} from "../src/engine.js";

const bundle = loadBundle(fileURLToPath(new URL("../modes/", import.meta.url)));

/** Saxta sample: çağırışları qeyd edir, növbəti cavabı verir. */
function fakeSample(replies = []) {
  const calls = [];
  const fn = async (input, opts) => {
    calls.push({ input: structuredClone(input), opts });
    const text = replies.length ? replies.shift() : `cavab ${calls.length}`;
    return { text, truncated: false };
  };
  fn.calls = calls;
  return fn;
}

const roles = (arr) => arr.map((m) => m.role).join(",");

test("buildInstructions: preamble, rejim, ayarlar", () => {
  const t = buildInstructions(bundle, "socratic", { intensity: "hard", length: "normal", language: "en" });
  assert.ok(t.includes(bundle.common.preamble));
  assert.ok(t.includes("MODE: Socratic"));
  assert.ok(t.includes(bundle.modes.socratic.prompt));
  assert.ok(t.includes(bundle.common.intensity.hard));
  assert.ok(t.includes(bundle.common.length.normal));
  assert.ok(t.includes("Reply language: English"));
  assert.ok(!t.includes("VOICE FORMAT"));
});

test("buildInstructions: default dil Azərbaycan dilidir; çoxsəsli rejimdə voice formatı var", () => {
  const t = buildInstructions(bundle, "panel");
  assert.ok(t.includes("Reply language: Azerbaijani"));
  assert.ok(t.includes("VOICE FORMAT"));
  assert.ok(t.includes(bundle.common.intensity.standard));
  assert.ok(t.includes(bundle.common.length.short));
});

test("naməlum rejim və naməlum ayar xəta verir", () => {
  assert.throws(() => buildInstructions(bundle, "nope"), { code: "unknown_mode" });
  assert.throws(() => buildInstructions(bundle, "socratic", { intensity: "extreme" }), { code: "bad_setting" });
  assert.throws(() => buildInstructions(bundle, "socratic", { length: "huge" }), { code: "bad_setting" });
});

test("buildFirstMessage: mövzu daxildir, boş mövzu rədd olunur", () => {
  const m = buildFirstMessage(bundle, "feynman", "  İnflyasiya  ");
  assert.ok(m.includes("<topic>\nİnflyasiya\n</topic>"));
  assert.ok(m.endsWith("Begin the session now."));
  assert.throws(() => buildFirstMessage(bundle, "feynman", "   "), { code: "empty_topic" });
});

test("bütün rejimlər üçün təlimat qurulur", () => {
  for (const id of bundle.order) {
    const t = buildFirstMessage(bundle, id, "test mövzusu", { intensity: "gentle", length: "long" });
    assert.ok(t.includes(bundle.modes[id].prompt), id);
    assert.ok(buildWrapUpPrompt(bundle, id).includes(bundle.modes[id].wrapUp), id);
  }
});

test("listModes və modesByCategory", () => {
  const n = bundle.order.length;
  assert.equal(listModes(bundle).length, n);
  const groups = modesByCategory(bundle);
  assert.equal(groups.reduce((sum, g) => sum + g.modes.length, 0), n);
  assert.deepEqual(
    groups.map((g) => g.id),
    bundle.categories.map((c) => c.id),
  );
  // Tənqid, İdrak, Fəlsəfə, Yaradıcılıq, Qərar, Strategiya, Simulyasiya, Özünüdərk
  assert.deepEqual(groups.map((g) => g.modes.length), [7, 7, 6, 3, 5, 3, 4, 2]);
});

test("session.start: bir user mesajı göndərir, cache=false, modelTier rejimdən", async () => {
  const sample = fakeSample(["Salam"]);
  const s = createSession({ bundle, modeId: "rubber-duck", topic: "Kod işləmir", sample });
  const r = await s.start();
  assert.equal(r.text, "Salam");
  assert.equal(sample.calls.length, 1);
  assert.equal(roles(sample.calls[0].input), "user");
  assert.ok(sample.calls[0].input[0].content.includes("Kod işləmir"));
  assert.equal(sample.calls[0].opts.cache, false);
  assert.equal(sample.calls[0].opts.modelTier, "quick");
  assert.equal(roles(s.messages), "user,assistant");
});

test("session.send: rollar növbələşir və user ilə bitir; callOpts ötürülür", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq nədir?", sample });
  await s.start();
  const onText = () => {};
  await s.send("Seçim edə bilmək", { onText, modelTier: "complex" });
  const last = sample.calls[1];
  assert.equal(roles(last.input), "user,assistant,user");
  assert.equal(last.input[2].content, "Seçim edə bilmək");
  assert.equal(last.opts.onText, onText);
  assert.equal(last.opts.modelTier, "complex");
  assert.equal(roles(s.messages), "user,assistant,user,assistant");
});

test("send start-dan əvvəl və boş mesajla rədd olunur", async () => {
  const s = createSession({ bundle, modeId: "socratic", topic: "X", sample: fakeSample() });
  await assert.rejects(s.send("salam"), { code: "not_started" });
  await s.start();
  await assert.rejects(s.send("   "), { code: "empty_message" });
  await assert.rejects(s.start(), { code: "already_started" });
});

test("mövzu və mesaj uzunluq limiti", async () => {
  assert.throws(
    () => createSession({ bundle, modeId: "socratic", topic: "x".repeat(50), maxTopicChars: 10, sample: fakeSample() }),
    { code: "topic_too_long" },
  );
  assert.throws(() => createSession({ bundle, modeId: "socratic", topic: "", sample: fakeSample() }), { code: "empty_topic" });
  const s = createSession({ bundle, modeId: "socratic", topic: "X", maxMessageChars: 5, sample: fakeSample() });
  await s.start();
  await assert.rejects(s.send("çox uzun mesaj"), { code: "message_too_long" });
});

test("sample yoxdursa aydın xəta", () => {
  assert.throws(() => createSession({ bundle, modeId: "socratic", topic: "X", sample: null }), { code: "no_sample" });
});

test("xəta olarsa vəziyyət dəyişmir və sessiya məşğul qalmır", async () => {
  let fail = false;
  const sample = async () => {
    if (fail) throw Object.assign(new Error("limit"), { code: "rate_limited", text: "yarımçıq" });
    return { text: "ok", truncated: false };
  };
  const s = createSession({ bundle, modeId: "socratic", topic: "X", sample });
  await s.start();
  fail = true;
  await assert.rejects(s.send("cavab"), (e) => {
    assert.equal(classifyError(e), "rate_limit");
    assert.equal(e.text, "yarımçıq");
    return true;
  });
  assert.equal(roles(s.messages), "user,assistant");
  assert.equal(s.busy, false);
  fail = false;
  await s.send("cavab");
  assert.equal(roles(s.messages), "user,assistant,user,assistant");
});

test("eyni anda iki sorğu: ikincisi busy xətası alır", async () => {
  let release;
  const gate = new Promise((r) => (release = r));
  const sample = async () => {
    await gate;
    return { text: "ok", truncated: false };
  };
  const s = createSession({ bundle, modeId: "socratic", topic: "X", sample });
  const first = s.start();
  assert.equal(s.busy, true);
  await assert.rejects(s.start(), (e) => e.code === "busy" || e.code === "already_started");
  release();
  await first;
  assert.equal(s.busy, false);
});

test("truncated bayrağı qaytarılır", async () => {
  const sample = async () => ({ text: "kəsildi...", truncated: true });
  const s = createSession({ bundle, modeId: "socratic", topic: "X", sample });
  const r = await s.start();
  assert.equal(r.truncated, true);
  assert.equal(s.truncated, true);
});

test("regenerate son cavabı əvəz edir", async () => {
  const sample = fakeSample(["birinci", "ikinci"]);
  const s = createSession({ bundle, modeId: "socratic", topic: "X", sample });
  await s.start();
  await s.regenerate();
  assert.equal(roles(sample.calls[1].input), "user");
  assert.equal(s.messages.at(-1).content, "ikinci");
  assert.equal(s.messages.length, 2);
});

test("undo son mübadiləni geri alır və mətni qaytarır", async () => {
  const s = createSession({ bundle, modeId: "socratic", topic: "X", sample: fakeSample() });
  await s.start();
  assert.throws(() => s.undo(), { code: "bad_state" });
  await s.send("səhv cavab");
  assert.equal(s.undo(), "səhv cavab");
  assert.equal(roles(s.messages), "user,assistant");
});

test("wrapUp: messages dəyişmir, summary saxlanır, sorğu user ilə bitir", async () => {
  const sample = fakeSample(["a", "XÜLASƏ"]);
  const s = createSession({ bundle, modeId: "five-whys", topic: "X", sample });
  await s.start();
  const before = s.messages;
  const r = await s.wrapUp();
  assert.equal(r.text, "XÜLASƏ");
  assert.equal(s.summary, "XÜLASƏ");
  assert.deepEqual(s.messages, before);
  const input = sample.calls[1].input;
  assert.equal(input.at(-1).role, "user");
  assert.ok(input.at(-1).content.includes(bundle.modes["five-whys"].wrapUp));
  assert.ok(input.at(-1).content.includes("Azerbaijani"));
});

test("serialize / restoreSession dövrü", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "panel", topic: "İşə keçim?", settings: { intensity: "hard" }, sample });
  await s.start();
  await s.send("Maaş vacibdir");
  await s.wrapUp();
  const saved = JSON.parse(JSON.stringify(s.serialize()));
  assert.equal(saved.modeId, "panel");
  assert.equal(saved.settings.intensity, "hard");
  const sample2 = fakeSample(["davam"]);
  const r = restoreSession({ bundle, sample: sample2, data: saved });
  assert.equal(r.summary, saved.summary);
  assert.equal(r.messages.length, 4);
  await r.send("Əlavə fikir");
  assert.equal(roles(sample2.calls[0].input), "user,assistant,user,assistant,user");
});

test("trimForSend: ən köhnə cütlər atılır, birinci mesaj qalır, rollar növbələşir, user ilə bitir", () => {
  const big = "x".repeat(1000);
  const msgs = [];
  for (let i = 0; i < 9; i++) msgs.push({ role: i % 2 === 0 ? "user" : "assistant", content: `${i}:${big}` });
  const { messages, trimmed } = trimForSend(msgs, 4500);
  assert.equal(trimmed, true);
  assert.ok(messages[0].content.startsWith("0:"));
  assert.ok(messages[0].content.includes("omitted"));
  assert.equal(messages.at(-1).content, msgs.at(-1).content);
  for (let i = 0; i < messages.length; i++) assert.equal(messages[i].role, i % 2 === 0 ? "user" : "assistant");
  assert.ok(messages.length < msgs.length);
  assert.equal(msgs[0].content.includes("omitted"), false, "orijinal dəyişməməlidir");
});

test("trimForSend: qısa tarixçəyə toxunmur", () => {
  const msgs = [
    { role: "user", content: "a" },
    { role: "assistant", content: "b" },
    { role: "user", content: "c" },
  ];
  const r = trimForSend(msgs, 100000);
  assert.equal(r.trimmed, false);
  assert.deepEqual(r.messages, msgs);
});

test("session: uzun tarixçə sample-a trim olunmuş göndərilir", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "X", maxChars: 6000, sample });
  await s.start();
  for (let i = 0; i < 6; i++) await s.send(`mesaj ${i} ${"y".repeat(1500)}`);
  const sent = sample.calls.at(-1).input;
  assert.ok(sent.length < s.messages.length + 1);
  assert.equal(sent.at(-1).role, "user");
  assert.ok(s.messages.length >= 14, "saxlanan tarixçə trim olunmur");
});

test("parseVoices: tam teqlər və teqdən kənar mətn", () => {
  const v = parseVoices('Giriş<voice name="Kant">Birinci.</voice>\n<voice name="Moderator">Sual?</voice>');
  assert.deepEqual(v, [
    { name: null, text: "Giriş", done: true },
    { name: "Kant", text: "Birinci.", done: true },
    { name: "Moderator", text: "Sual?", done: true },
  ]);
});

test("parseVoices: axın zamanı yarımçıq teq və yarımçıq açılış gizlədilir", () => {
  assert.deepEqual(parseVoices('<voice name="Kant">Salam dün'), [{ name: "Kant", text: "Salam dün", done: false }]);
  assert.deepEqual(parseVoices('<voice name="Kant">Salam</voice><voice name="Ni'), [
    { name: "Kant", text: "Salam", done: true },
  ]);
  assert.deepEqual(parseVoices('<voice name="Kant">Salam</voice><vo'), [{ name: "Kant", text: "Salam", done: true }]);
  assert.deepEqual(parseVoices('<voice name="Kant">Salam</voi'), [{ name: "Kant", text: "Salam", done: false }]);
  assert.deepEqual(parseVoices(""), []);
  assert.deepEqual(parseVoices("sadə mətn"), [{ name: null, text: "sadə mətn", done: true }]);
});

test("parseVoices: teq daxilində < işarəsi olan adi mətn pozulmur", () => {
  const v = parseVoices('<voice name="A">2 < 3 və 5 > 4</voice>');
  assert.equal(v[0].text, "2 < 3 və 5 > 4");
});

test("classifyError", () => {
  assert.equal(classifyError({ code: "not_granted" }), "consent");
  assert.equal(classifyError({ code: "rate_limited" }), "rate_limit");
  assert.equal(classifyError({ code: "busy" }), "busy");
  assert.equal(classifyError({ name: "AbortError" }), "aborted");
  assert.equal(classifyError(new Error("x")), "other");
  assert.equal(classifyError(undefined), "other");
});

// --- Model və effort (Ayarlar pəncərəsi) ---

test("default model Sonnet, effort Avto: sample-a model gedir, effort getmir, modelTier yanında qalır", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample });
  assert.equal(DEFAULT_MODEL, "claude-sonnet-5-5");
  assert.ok(MODELS.some((m) => m.id === DEFAULT_MODEL));
  assert.equal(s.settings.model, DEFAULT_MODEL);
  assert.equal(s.settings.effort, null);
  await s.start();
  assert.equal(sample.calls[0].opts.model, DEFAULT_MODEL);
  assert.ok(!("effort" in sample.calls[0].opts));
  assert.equal(sample.calls[0].opts.modelTier, "default");
});

test("köhnə saxlanmış model: null (Avto) bərpada Sonnet olur", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "panel", topic: "İş dəyişim?", sample, settings: { model: null } });
  assert.equal(s.settings.model, DEFAULT_MODEL);
  await s.start();
  const data = s.serialize();
  data.settings = { ...data.settings, model: null };
  const r = restoreSession({ bundle, sample, data });
  assert.equal(r.settings.model, DEFAULT_MODEL);
  await r.send("davam");
  assert.equal(sample.calls.at(-1).opts.model, DEFAULT_MODEL);
  assert.equal(sample.calls.at(-1).opts.modelTier, "complex");
});

test("seçilmiş model/effort sample-a ötürülür, modelTier yanında qalır, modelApplied qaytarılır", async () => {
  const calls = [];
  const sample = async (input, opts) => {
    calls.push(opts);
    return { text: "ok", truncated: false, modelApplied: opts.model };
  };
  const s = createSession({
    bundle, modeId: "panel", topic: "İş dəyişim?", sample,
    settings: { model: MODELS[1].id, effort: "high" },
  });
  const r = await s.start();
  assert.equal(calls[0].model, "claude-sonnet-5-5");
  assert.equal(calls[0].effort, "high");
  assert.equal(calls[0].modelTier, "complex");
  assert.equal(r.modelApplied, "claude-sonnet-5-5");
  // Təlimat mətninə model/effort düşmür
  assert.ok(!s.messages[0].content.includes("claude-sonnet"));
});

test("naməlum effort və boş model rədd olunur; EFFORTS siyahısı", () => {
  const sample = fakeSample();
  assert.deepEqual([...EFFORTS], ["low", "medium", "high"]);
  assert.throws(() => createSession({ bundle, modeId: "socratic", topic: "x", sample, settings: { effort: "max" } }), { code: "bad_setting" });
  assert.throws(() => createSession({ bundle, modeId: "socratic", topic: "x", sample, settings: { model: "  " } }), { code: "bad_setting" });
});

test("setSettings: model növbəti çağırışdan keçərlidir, null default-a (Sonnet, effort Avto) qaytarır", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample });
  await s.start();
  s.setSettings({ model: "claude-opus-5-5", effort: "low" });
  await s.send("cavab");
  assert.equal(sample.calls[1].opts.model, "claude-opus-5-5");
  assert.equal(sample.calls[1].opts.effort, "low");
  s.setSettings({ model: null, effort: null });
  await s.send("yenə");
  assert.equal(sample.calls[2].opts.model, DEFAULT_MODEL);
  assert.ok(!("effort" in sample.calls[2].opts));
});

test("setSettings: dil/uzunluq dəyişəndə birinci mesaj yenidən qurulur, qalanlar toxunulmur", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample });
  await s.start();
  await s.send("birinci cavab");
  s.setSettings({ language: "en", length: "long" });
  const m = s.messages;
  assert.ok(m[0].content.includes("Reply language: English"));
  assert.ok(m[0].content.includes(bundle.common.length.long));
  assert.ok(m[0].content.includes("<topic>\nAzadlıq\n</topic>"));
  assert.equal(m[2].content, "birinci cavab");
  assert.equal(roles(m), "user,assistant,user,assistant");
  // xülasə də yeni dildə
  await s.wrapUp();
  assert.ok(sample.calls.at(-1).input.at(-1).content.includes("Reply language: English"));
});

test("setSettings: səhv dəyər heç nəyi dəyişmir; sorğu gedərkən busy", async () => {
  let release;
  const sample = (input, opts) => new Promise((res) => { release = () => res({ text: "ok", truncated: false }); });
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample });
  assert.throws(() => s.setSettings({ intensity: "extreme" }), { code: "bad_setting" });
  assert.equal(s.settings.intensity, "standard");
  const p = s.start();
  assert.throws(() => s.setSettings({ model: "claude-opus-5-5" }), { code: "busy" });
  release();
  await p;
  assert.equal(s.settings.model, DEFAULT_MODEL);
});

test("serialize/restore model və effort-u saxlayır", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample, settings: { model: "claude-haiku-5-5", effort: "medium" } });
  await s.start();
  const r = restoreSession({ bundle, sample, data: JSON.parse(JSON.stringify(s.serialize())) });
  assert.equal(r.settings.model, "claude-haiku-5-5");
  assert.equal(r.settings.effort, "medium");
  await r.send("davam");
  assert.equal(sample.calls.at(-1).opts.model, "claude-haiku-5-5");
});

// --- Xülasə formatı (məşqçi rəyi, növbəti suallar) və yığcam saxlama ---

test("buildWrapUpPrompt: coach/next formatı hər rejimdə var", () => {
  for (const id of bundle.order) {
    const p = buildWrapUpPrompt(bundle, id);
    assert.ok(p.includes("<coach") && p.includes("<next>"), id);
    assert.ok(p.indexOf(bundle.modes[id].wrapUp) < p.indexOf("<coach"), id);
  }
});

test("parseWrapUp: bloklar ayrılır, ballar və sətirlər oxunur", () => {
  const text = 'Başlanğıc: X.\n\n**Nə dəyişdi**\nY.\n<coach clarity="4" evidence="2" logic="5">\n+ Tərifi dəqiqləşdirdin.\n− Sübut yox idi.\n> Nümunə gətir.\n</coach>\n<next>\n1. Birinci sual?\n- İkinci sual?\nÜçüncü sual?\n</next>';
  const r = parseWrapUp(text);
  assert.equal(r.body, "Başlanğıc: X.\n\n**Nə dəyişdi**\nY.");
  assert.deepEqual(r.coach.scores, { clarity: 4, evidence: 2, logic: 5 });
  assert.equal(r.coach.plus, "Tərifi dəqiqləşdirdin.");
  assert.equal(r.coach.minus, "Sübut yox idi.");
  assert.equal(r.coach.tip, "Nümunə gətir.");
  assert.deepEqual(r.next, ["Birinci sual?", "İkinci sual?", "Üçüncü sual?"]);
});

test("parseWrapUp: köhnə xülasə, səhv ballar və axın zamanı yarımçıq blok", () => {
  assert.deepEqual(parseWrapUp("Sadəcə mətn"), { body: "Sadəcə mətn", coach: null, next: [], map: null });
  const bad = parseWrapUp('M\n<coach clarity="9" evidence="x">\n+ yaxşı\n</coach>');
  assert.deepEqual(bad.coach.scores, { clarity: null, evidence: null, logic: null });
  assert.equal(bad.coach.plus, "yaxşı");
  assert.equal(parseWrapUp("Mətn\n<coa").body, "Mətn");
  assert.equal(parseWrapUp('Mətn\n<coach clarity="3"').body, "Mətn");
  const half = parseWrapUp('Mətn\n<coach clarity="3" evidence="4" logic="2">\n+ yarım');
  assert.equal(half.body, "Mətn");
  assert.equal(half.coach.plus, "yarım");
  assert.equal(parseWrapUp("a < b deyil").body, "a < b deyil");
});

test("compactData + restoreSession: təlimat atılır, bərpada yenidən qurulur", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample, settings: { language: "en", model: "claude-opus-5-5" } });
  await s.start();
  await s.send("cavab");
  const full = s.serialize();
  const c = compactData(full);
  assert.equal(c.compact, true);
  assert.equal(c.messages.length, full.messages.length - 1);
  assert.ok(!JSON.stringify(c).includes(bundle.common.preamble.slice(0, 60)));
  const r = restoreSession({ bundle, sample, data: JSON.parse(JSON.stringify(c)) });
  assert.deepEqual(r.messages, full.messages);
  assert.equal(r.settings.model, "claude-opus-5-5");
});

test("compactData: təkrar çağırış mesaj atmır (bərpa olunmuş zəncir hər dövrdə yenidən yazılır)", async () => {
  const sample = fakeSample();
  const s = createSession({ bundle, modeId: "socratic", topic: "Azadlıq", sample });
  await s.start();
  await s.send("cavab");
  const once = compactData(s.serialize());
  const twice = compactData(JSON.parse(JSON.stringify(once)));
  assert.deepEqual(twice, once);
  assert.notEqual(twice.messages, once.messages); // surət: mənbəni dəyişmək olar
  assert.deepEqual(restoreSession({ bundle, sample, data: twice }).messages, s.messages);
});

test("restoreSession: pozulmuş məlumat aydın xəta verir", () => {
  const sample = fakeSample();
  assert.throws(() => restoreSession({ bundle, sample, data: null }), { code: "bad_data" });
  assert.throws(() => restoreSession({ bundle, sample, data: { modeId: "socratic", topic: "x", messages: [{ role: "system", content: "x" }] } }), { code: "bad_data" });
  assert.throws(() => restoreSession({ bundle, sample, data: { modeId: "nope", topic: "x", compact: true, messages: [] } }), { code: "unknown_mode" });
});

test("parseVoices: sonda '<' ilə başlayan adi mətn silinmir", () => {
  const v = parseVoices('<voice name="A">bir</voice>\nx < y deyil');
  assert.equal(v.at(-1).text, "x < y deyil");
  assert.equal(parseVoices('<voice name="A">bir</voice><voice name="Ka').length, 1);
});

test("mərhələ təlimatı yalnız mərhələli rejimlərə düşür", () => {
  const soc = buildInstructions(bundle, "socratic");
  assert.match(soc, /STAGE MARKER/);
  assert.match(soc, /<stage n="K"\/>/);
  assert.match(soc, /\n1\. definition: /);
  assert.match(soc, /\n5\. revision: /);
  assert.doesNotMatch(soc, /\{STAGES\}/);
  assert.doesNotMatch(buildInstructions(bundle, "devils-advocate"), /STAGE MARKER/);
  assert.doesNotMatch(buildInstructions(bundle, "panel"), /STAGE MARKER/);
});

test("splitStage: işarəni ayırır, axında yarımçıq işarəni gizlədir", () => {
  assert.deepEqual(splitStage('Sual nədir?\n<stage n="2"/>'), { text: "Sual nədir?", stage: 2 });
  assert.deepEqual(splitStage("Sual?\n<stage n='3'></stage>"), { text: "Sual?", stage: 3 });
  assert.deepEqual(splitStage("Adi mətn"), { text: "Adi mətn", stage: null });
  assert.equal(splitStage("Sual?\n<sta", { streaming: true }).text, "Sual?");
  assert.equal(splitStage("Sual?\n<stage n=", { streaming: true }).text, "Sual?");
  assert.equal(splitStage("a < b", { streaming: false }).text, "a < b");
  assert.equal(splitStage("x <", { streaming: false }).text, "x <");
});

test("splitStage: axında '<' + boşluqdan sonrakı adi mətn gizlənmir, yarımçıq teq gizlənir", () => {
  const live = (t) => splitStage(t, { streaming: true }).text;
  assert.equal(live("Əgər x < y olarsa, bu da görünür."), "Əgər x < y olarsa, bu da görünür.");
  assert.equal(live("Qiymət 5 <\n10 deyil"), "Qiymət 5 <\n10 deyil");
  assert.equal(live("a <s b"), "a <s b");
  assert.equal(live("Sual?\n<"), "Sual?");
  assert.equal(live("Sual?\n<se"), "Sual?");
  assert.equal(live('Sual?\n<stage n="2"'), "Sual?");
  assert.equal(live("Sual?\n<secret>gizli"), "Sual?");
  assert.equal(live("Sual?\n</secret"), "Sual?");
});

test("parseWrapUp: '<' + boşluq adi mətndir, yarımçıq teq atributla gizlənir", () => {
  assert.equal(parseWrapUp("Nəticə: x < y və a <n b").body, "Nəticə: x < y və a <n b");
  assert.equal(parseWrapUp('Mətn\n<coach clarity="4" evid').body, "Mətn");
  assert.equal(parseWrapUp("Mətn\n<nex").body, "Mətn");
});

test("currentStage: son işarəli cavab, hədd daxilində", () => {
  const msgs = [
    { role: "user", content: "təlimat" },
    { role: "assistant", content: 'a <stage n="1"/>' },
    { role: "user", content: "b" },
    { role: "assistant", content: 'c <stage n="3"/>' },
    { role: "user", content: "d" },
    { role: "assistant", content: "işarəsiz cavab" },
  ];
  assert.equal(currentStage(msgs, 5), 3);
  assert.equal(currentStage(msgs, 2), 2);
  assert.equal(currentStage(msgs.slice(0, 1), 5), null);
  assert.equal(currentStage([{ role: "assistant", content: '<stage n="0"/>' }], 4), 1);
  assert.equal(currentStage(msgs, 0), null);
});

test("xəritə təlimatı yalnız xəritəli rejimlərin xülasəsinə düşür", () => {
  const da = buildWrapUpPrompt(bundle, "devils-advocate");
  assert.match(da, /<map>/);
  assert.match(da, /ROOT: the person's claim/);
  assert.ok(da.indexOf("<map>") > da.indexOf("<next>"));
  assert.match(da, /Reply language: Azerbaijani\.$/);
  assert.doesNotMatch(buildWrapUpPrompt(bundle, "feynman"), /<map>/);
  assert.doesNotMatch(buildWrapUpPrompt(bundle, "rubber-duck"), /<map>/);
});

test("parseWrapUp: <map> ağac kimi oxunur, mətndən çıxır", () => {
  const text = [
    "**Tezis**\nPul xoşbəxtliyi artırmır.",
    '<coach clarity="3" evidence="2" logic="4">\n+ a\n- b\n> c\n</coach>',
    "<next>\nS1\nS2\n</next>",
    "<map>",
    "root: Pul xoşbəxtliyi artırmır",
    "branch: Yoxsulluqda pul stresi azaldır",
    "reply: Müəyyən həddən sonra təsir azalır",
    "status: held",
    "- branch: Pul vaxt alır",
    "status: OPEN.",
    "branch: Araşdırmalar əksini göstərir",
    "reply: Qəbul edirəm",
    "status: conceded",
    "reply: ikinci cavab nəzərə alınmır",
    "unresolved: Xoşbəxtlik nə ilə ölçülür?",
    "bilinməyən sətir",
    "end: Müəyyən gəlirdən sonra az artırır",
    "</map>",
    '<stage n="4"/>',
  ].join("\n");
  const r = parseWrapUp(text);
  assert.equal(r.body, "**Tezis**\nPul xoşbəxtliyi artırmır.");
  assert.equal(r.coach.scores.logic, 4);
  assert.deepEqual(r.next, ["S1", "S2"]);
  assert.equal(r.map.root, "Pul xoşbəxtliyi artırmır");
  assert.equal(r.map.branches.length, 3);
  assert.deepEqual(r.map.branches[0], { text: "Yoxsulluqda pul stresi azaldır", reply: "Müəyyən həddən sonra təsir azalır", status: "held" });
  assert.deepEqual(r.map.branches[1], { text: "Pul vaxt alır", reply: null, status: "open" });
  assert.deepEqual(r.map.branches[2], { text: "Araşdırmalar əksini göstərir", reply: "Qəbul edirəm", status: "conceded" });
  assert.deepEqual(r.map.unresolved, ["Xoşbəxtlik nə ilə ölçülür?"]);
  assert.equal(r.map.end, "Müəyyən gəlirdən sonra az artırır");
});

test("parseWrapUp: xəritəsiz və axında yarımçıq <map>", () => {
  assert.equal(parseWrapUp("Sadə xülasə").map, null);
  const partial = parseWrapUp("Xülasə\n<map>\nroot: Tezis\nbranch: Etiraz\nsta");
  assert.equal(partial.body, "Xülasə");
  assert.equal(partial.map.root, "Tezis");
  assert.equal(partial.map.branches[0].status, null);
  assert.equal(parseWrapUp("Xülasə\n<ma").body, "Xülasə");
  assert.equal(parseWrapUp("<map>\n</map>").map, null);
});
