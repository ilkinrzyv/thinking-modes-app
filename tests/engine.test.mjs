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

test("bütün 17 rejim üçün təlimat qurulur", () => {
  for (const id of bundle.order) {
    const t = buildFirstMessage(bundle, id, "test mövzusu", { intensity: "gentle", length: "long" });
    assert.ok(t.includes(bundle.modes[id].prompt), id);
    assert.ok(buildWrapUpPrompt(bundle, id).includes(bundle.modes[id].wrapUp), id);
  }
});

test("listModes və modesByCategory", () => {
  assert.equal(listModes(bundle).length, 17);
  const groups = modesByCategory(bundle);
  assert.equal(groups.reduce((n, g) => n + g.modes.length, 0), 17);
  assert.deepEqual(groups.map((g) => g.modes.length), [5, 5, 4, 3]);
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
