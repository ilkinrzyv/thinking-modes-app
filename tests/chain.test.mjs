import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadBundle } from "../scripts/build-modes.mjs";
import {
  CHAIN_LIMITS,
  validateChains,
  getChain,
  listChains,
  chainCostFloor,
  buildStepTopic,
  createChainRun,
  restoreChainRun,
} from "../src/chain.js";

const bundle = loadBundle(fileURLToPath(new URL("../modes/", import.meta.url)));
const chainsData = JSON.parse(readFileSync(new URL("../chains/chains.json", import.meta.url), "utf8"));
const chains = chainsData.chains;

const isWrapUp = (input) => {
  const last = Array.isArray(input) ? input[input.length - 1] : { content: String(input) };
  return last.content.includes("The session is ending");
};

/** Saxta sample: cavabları sayır; xülasə sorğularına XÜLASƏ-n qaytarır. failOn: çağırış nömrələri (1-dən) */
function fakeSample({ failOn = [], pause = null } = {}) {
  const calls = [];
  const fn = async (input, opts) => {
    calls.push({ input: structuredClone(input), opts });
    const n = calls.length;
    if (pause) await pause;
    if (failOn.includes(n)) {
      const e = new Error("saxta xəta");
      e.code = "rate_limited";
      throw e;
    }
    const text = isWrapUp(input) ? `XÜLASƏ-${n}` : `cavab-${n}`;
    return { text, truncated: false };
  };
  fn.calls = calls;
  return fn;
}

const idea = getChain(chains, "idea-chain"); // socratic → steelman → red-team
const mk = (sample, extra = {}) =>
  createChainRun({ bundle, chain: idea, topic: "Hər kəs proqramlaşdırmağı öyrənməlidir.", settings: { language: "az" }, sample, ...extra });

test("göndərilən zəncirlər bundle-a qarşı doğrulamadan keçir", () => {
  assert.deepEqual(validateChains(bundle, chainsData), []);
  assert.equal(chains.length, 6);
  assert.deepEqual(
    listChains(chainsData).map((c) => c.id),
    ["idea-chain", "belief-test", "decision-chain", "defense-prep", "interview-prep", "hard-talk-prep"],
  );
});

test("validateChains: pozulmuş zəncirləri tutur", () => {
  const bad = structuredClone(chains);
  bad[0].steps[1].mode = "yoxdur";
  bad[1].steps[2].mode = "socratic"; // təkrar
  bad[2].steps[1].handoff = "qısa";
  bad[3].steps[0].handoff = "x".repeat(80); // ilk addımda olmamalıdır
  bad[4].steps = [bad[4].steps[0]]; // az addım
  bad[5].id = "idea-chain"; // təkrar id
  bad[0].steps[0].label.az = "x".repeat(CHAIN_LIMITS.labelMax + 1);
  const errors = validateChains(bundle, bad).join("\n");
  assert.match(errors, /naməlum rejim "yoxdur"/);
  assert.match(errors, /\[belief-test\] addım 3: rejim zəncirdə təkrarlanır/);
  assert.match(errors, /\[decision-chain\] addım 2: handoff/);
  assert.match(errors, /\[defense-prep\] addım 1: ilk addımda handoff olmamalıdır/);
  assert.match(errors, /\[interview-prep\] addım sayı/);
  assert.match(errors, /id təkrarlanır/);
  assert.match(errors, /label\.az/);
  assert.ok(validateChains(bundle, []).length > 0);
});

test("getChain: naməlum id xəta verir; chainCostFloor", () => {
  assert.throws(() => getChain(chainsData, "yoxdur"), (e) => e.code === "unknown_chain");
  assert.equal(chainCostFloor(idea), 6);
});

test("buildStepTopic: ilkin mövzu, xülasələr və handoff daxildir", () => {
  const t = buildStepTopic({
    originalTopic: "Mövzu A",
    batons: [
      { name: "Socratic", summary: "S1 mətni" },
      { name: "Steelman", summary: "S2 mətni" },
    ],
    handoff: "Do the thing.",
  });
  assert.ok(t.includes("ORIGINAL TOPIC:\nMövzu A"));
  assert.ok(t.includes("[Step 1: Socratic]\nS1 mətni"));
  assert.ok(t.includes("[Step 2: Steelman]\nS2 mətni"));
  assert.ok(t.includes("WHAT TO DO IN THIS STEP:\nDo the thing."));
  assert.ok(t.indexOf("S1 mətni") < t.indexOf("S2 mətni"));
});

test("buildStepTopic: həmişə maxChars-a sığır, ən yeni xülasə üstünlük alır", () => {
  const long = (c) => c.repeat(5000);
  const max = 3000;
  const t = buildStepTopic({
    originalTopic: long("o"),
    batons: [
      { name: "A", summary: long("a") },
      { name: "B", summary: long("b") },
      { name: "C", summary: long("c") },
    ],
    handoff: "H".repeat(300),
    maxChars: max,
  });
  assert.ok(t.length <= max, `uzunluq ${t.length}`);
  const count = (ch) => [...t].filter((x) => x === ch).length;
  assert.ok(count("c") > count("a"), "yeni xülasə köhnədən çox yer almalıdır");
  assert.ok(count("c") > count("b"));
  assert.ok(t.includes("…"));
});

test("buildStepTopic: boş xülasələr atılır; yer yoxdursa xəta", () => {
  const t = buildStepTopic({ originalTopic: "x", batons: [{ name: "A", summary: "  " }], handoff: "H" });
  assert.ok(!t.includes("PREVIOUS STEPS"));
  assert.throws(
    () => buildStepTopic({ originalTopic: "x", batons: [], handoff: "H".repeat(500), maxChars: 200 }),
    (e) => e.code === "topic_too_long",
  );
});

test("tam axın: start → send → next → finish; sorğu sayı və baton", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  assert.equal(run.stepIndex, -1);
  assert.deepEqual(run.status.map((s) => s.state), ["pending", "pending", "pending"]);

  await run.start(); // çağırış 1: socratic ilk cavab
  assert.equal(run.stepIndex, 0);
  assert.equal(run.step.mode, "socratic");
  await run.send("mənim cavabım"); // 2
  assert.equal(run.canNext, true);

  const r = await run.next(); // 3: xülasə, 4: steelman ilk cavab
  assert.equal(sample.calls.length, 4);
  assert.equal(r.text, "cavab-4");
  assert.equal(run.stepIndex, 1);
  assert.equal(run.session.modeId, "steelman");
  assert.deepEqual(run.status.map((s) => s.state), ["done", "current", "pending"]);

  // 4-cü çağırışın ilk mesajında: steelman təlimatı, ilkin mövzu, əvvəlki xülasə, handoff
  const first = sample.calls[3].input[0].content;
  assert.ok(first.includes(`MODE: ${bundle.modes.steelman.name.en}`));
  assert.ok(first.includes("Hər kəs proqramlaşdırmağı öyrənməlidir."));
  assert.ok(first.includes("XÜLASƏ-3"));
  assert.ok(first.includes(idea.steps[1].handoff));
  // xülasə sorğusu bütün söhbəti aparır: təlimat, cavab, mənim cavabım, cavab, xülasə sorğusu
  assert.equal(sample.calls[2].input.length, 5);
  assert.ok(isWrapUp(sample.calls[2].input));
});

test("tam axın: son addım və finish, report", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start(); //1
  await run.next(); //2 wrapUp, 3 start
  await run.next(); //4 wrapUp, 5 start
  assert.equal(run.isLast, true);
  assert.equal(run.canNext, false);
  await assert.rejects(() => run.next(), (e) => e.code === "no_next_step");

  const rep = await run.finish(); // 6 wrapUp
  assert.equal(sample.calls.length, 6);
  assert.equal(run.finished, true);
  assert.equal(rep.steps.length, 3);
  assert.deepEqual(rep.steps.map((s) => s.modeId), ["socratic", "steelman", "red-team"]);
  assert.deepEqual(rep.steps.map((s) => s.summary), ["XÜLASƏ-2", "XÜLASƏ-4", "XÜLASƏ-6"]);
  assert.ok(rep.steps.every((s) => !s.stale));
  assert.ok(rep.text.includes("# İdeyanı sına"));
  assert.ok(rep.text.includes("## 3. Zəif yerləri tap\nXÜLASƏ-6"));
  assert.deepEqual(run.status.map((s) => s.state), ["done", "done", "done"]);

  const again = await run.finish(); // təkrar çağırış əlavə sorğu göndərmir
  assert.equal(sample.calls.length, 6);
  assert.equal(again.steps.length, 3);
  await assert.rejects(() => run.send("x"), (e) => e.code === "finished");
});

test("üçüncü addımın mövzusunda hər iki əvvəlki xülasə var, handoff sonda", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.next();
  await run.next();
  const first = sample.calls[4].input[0].content; // 5-ci çağırış: red-team başlanğıcı
  assert.ok(first.includes(`MODE: ${bundle.modes["red-team"].name.en}`));
  assert.ok(first.includes("[Step 1: Socratic]\nXÜLASƏ-2"));
  assert.ok(first.includes("[Step 2: Steelman]\nXÜLASƏ-4"));
  assert.ok(first.indexOf("XÜLASƏ-4") < first.indexOf(idea.steps[2].handoff));
});

test("start uğursuz olarsa vəziyyət dəyişmir, təkrar cəhd işləyir", async () => {
  const sample = fakeSample({ failOn: [1] });
  const run = mk(sample);
  await assert.rejects(() => run.start(), (e) => e.code === "rate_limited");
  assert.equal(run.stepIndex, -1);
  assert.equal(run.session, null);
  assert.equal(run.busy, false);
  await run.start();
  assert.equal(run.stepIndex, 0);
});

test("next(): xülasə uğurlu, növbəti addım uğursuz → təkrar cəhd xülasəni yenidən istəmir", async () => {
  const sample = fakeSample({ failOn: [3] }); // 1 start, 2 wrapUp, 3 növbəti addım (uğursuz)
  const run = mk(sample);
  await run.start();
  await assert.rejects(() => run.next(), (e) => e.code === "rate_limited");
  assert.equal(sample.calls.length, 3);
  assert.equal(run.stepIndex, 0, "addım dəyişməməlidir");
  assert.equal(run.summaryFresh, true);
  assert.equal(run.busy, false);

  await run.next(); // yalnız 1 sorğu (növbəti addımın başlanğıcı)
  assert.equal(sample.calls.length, 4);
  assert.equal(run.stepIndex, 1);
});

test("next(): xülasə uğursuz olarsa heç nə dəyişmir", async () => {
  const sample = fakeSample({ failOn: [2] });
  const run = mk(sample);
  await run.start();
  await assert.rejects(() => run.next(), (e) => e.code === "rate_limited");
  assert.equal(run.stepIndex, 0);
  assert.equal(run.summaryFresh, false);
  assert.equal(run.session.summary, null);
});

test("xülasədən sonra yeni mesaj xülasəni köhnəldir: next yenidən xülasə istəyir", async () => {
  const sample = fakeSample({ failOn: [3] }); // 1 start, 2 wrapUp, 3 uğursuz
  const run = mk(sample);
  await run.start();
  await assert.rejects(() => run.next());
  assert.equal(run.summaryFresh, true);
  await run.send("bir də düşündüm"); // 4
  assert.equal(run.summaryFresh, false);
  await run.next(); // 5 yeni wrapUp, 6 növbəti addım
  assert.equal(sample.calls.length, 6);
  const first = sample.calls[5].input[0].content;
  assert.ok(first.includes("XÜLASƏ-5"));
  assert.ok(!first.includes("XÜLASƏ-2"));
});

test("regenerate və undo xülasəni köhnəldir", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.send("a");
  await run.finish(); // wrapUp → fresh
  assert.equal(run.summaryFresh, true);
  // finished olduğundan regenerate xəta verməlidir
  await assert.rejects(() => run.regenerate(), (e) => e.code === "finished");

  const run2 = mk(fakeSample());
  await run2.start();
  await run2.send("a");
  await run2.next();
  await run2.regenerate();
  assert.equal(run2.summaryFresh, false);
  await run2.send("b");
  assert.equal(run2.undo(), "b");
  assert.equal(run2.summaryFresh, false);
});

test("eyni anda iki əməliyyat: busy", async () => {
  let release;
  const gate = new Promise((r) => (release = r));
  const sample = fakeSample({ pause: gate });
  const run = mk(sample);
  const p = run.start();
  assert.equal(run.busy, true);
  await assert.rejects(() => run.start(), (e) => e.code === "busy" || e.code === "already_started");
  release();
  await p;
  assert.equal(run.busy, false);
});

test("start/send/next düzgün ardıcıllıq tələb edir", async () => {
  const run = mk(fakeSample());
  await assert.rejects(() => run.send("x"), (e) => e.code === "not_started");
  await assert.rejects(() => run.next(), (e) => e.code === "not_started");
  await assert.rejects(() => run.finish(), (e) => e.code === "not_started");
  await run.start();
  await assert.rejects(() => run.start(), (e) => e.code === "already_started");
});

test("boş mövzu, naməlum zəncir, sample yoxdur", () => {
  assert.throws(() => mk(fakeSample(), { topic: "  " }), (e) => e.code === "empty_topic");
  assert.throws(() => createChainRun({ bundle, chain: idea, topic: "x" }), (e) => e.code === "no_sample");
  assert.throws(() => createChainRun({ bundle, chain: { steps: [] }, topic: "x", sample: fakeSample() }), (e) => e.code === "bad_chain");
});

test("serialize / restoreChainRun: yarıda bərpa və davam", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.send("a");
  await run.next();
  const data = JSON.parse(JSON.stringify(run.serialize()));
  assert.equal(data.chainId, "idea-chain");
  assert.equal(data.index, 1);
  assert.equal(data.completed.length, 1);

  const sample2 = fakeSample();
  const run2 = restoreChainRun({ bundle, chains: chainsData, sample: sample2, data });
  assert.equal(run2.stepIndex, 1);
  assert.equal(run2.session.modeId, "steelman");
  assert.deepEqual(run2.status.map((s) => s.state), ["done", "current", "pending"]);
  await run2.send("davam");
  await run2.next();
  assert.equal(run2.stepIndex, 2);
  // üçüncü addımın mövzusunda 1-ci addımın xülasəsi bərpadan sonra da qalıb
  const first = sample2.calls[2].input[0].content;
  assert.ok(first.includes("[Step 1: Socratic]\nXÜLASƏ-"));
  await run2.finish();
  assert.equal(run2.report().steps.length, 3);
});

test("serialize: başlamamış və bitmiş zəncir", async () => {
  const fresh = mk(fakeSample());
  const d0 = fresh.serialize();
  assert.equal(d0.current, null);
  const r0 = restoreChainRun({ bundle, chains, sample: fakeSample(), data: d0 });
  assert.equal(r0.stepIndex, -1);
  await r0.start();
  assert.equal(r0.stepIndex, 0);

  const done = mk(fakeSample());
  await done.start();
  await done.next();
  await done.next();
  await done.finish();
  const r1 = restoreChainRun({ bundle, chains, sample: fakeSample(), data: JSON.parse(JSON.stringify(done.serialize())) });
  assert.equal(r1.finished, true);
  assert.equal(r1.report().steps.length, 3);
});

test("hər zəncirin ilk və sonrakı addımı real rejimlə başlaya bilir", async () => {
  for (const c of chains) {
    const sample = fakeSample();
    const run = createChainRun({ bundle, chain: c, topic: "Sınaq mövzusu", sample });
    await run.start();
    for (let i = 1; i < c.steps.length; i++) await run.next();
    assert.equal(run.stepIndex, c.steps.length - 1, c.id);
    await run.finish();
    // sorğu sayı: ən azı 2 * addım sayı (başlanğıclar + xülasələr)
    assert.equal(sample.calls.length, chainCostFloor(c), c.id);
  }
});

test("addım mövzusu maxTopicChars-a sığır (uzun xülasələrlə)", async () => {
  const big = "u".repeat(9000);
  const calls = [];
  const sample = async (input) => {
    calls.push(input);
    return { text: isWrapUp(input) ? big : "cavab", truncated: false };
  };
  const run = mk(sample);
  await run.start();
  await run.next();
  await run.next();
  const first = calls[calls.length - 1][0].content;
  const topicPart = first.slice(first.indexOf("<topic>") + 7, first.indexOf("</topic>"));
  assert.ok(topicPart.length <= 6000, `mövzu ${topicPart.length}`);
});

test("baton və hesabat: <coach>, <next>, <map> blokları və <stage> işarəsi ötürülmür", async () => {
  const calls = [];
  const rich = 'Əsas xülasə mətni.\n<coach clarity="3" evidence="2" logic="4">\n+ a\n- b\n> c\n</coach>\n<next>\nSual 1\n</next>\n<map>\nroot: Tezis\nbranch: Etiraz\n</map>';
  const sample = async (input) => {
    calls.push(input);
    return { text: isWrapUp(input) ? rich : 'cavab\n<stage n="2"/>', truncated: false };
  };
  const run = mk(sample);
  await run.start();
  await run.next();
  const first = calls[2][0].content; // steelman başlanğıcı
  assert.ok(first.includes("[Step 1: Socratic]\nƏsas xülasə mətni."));
  for (const tag of ["<coach", "<next>", "<map>", "<stage"]) assert.ok(!first.slice(first.indexOf("<topic>")).includes(tag), tag);
  await run.finish();
  const rep = run.report();
  assert.equal(rep.steps[0].summary, rich, "steps[].summary xam qalır (UI özü ayırır)");
  assert.ok(rep.text.includes("## 1. Aydınlaşdır\nƏsas xülasə mətni."));
  assert.ok(!rep.text.includes("<coach"));
});

// ---- İki mərhələli keçid (UI: xülasəni gör və redaktə et; design/decisions.md H3) ----
const topicOf = (call) => call.input[0].content;

test("summarize(): xülasə alınır, addım dəyişmir; next() əlavə xülasə sorğusu göndərmir", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.send("cavabım");
  const r = await run.summarize();
  assert.equal(r.summary, "XÜLASƏ-3");
  assert.equal(r.baton, "XÜLASƏ-3");
  assert.equal(run.stepIndex, 0);
  assert.equal(run.summaryFresh, true);
  await run.next();
  assert.equal(sample.calls.length, 4); // start, send, summarize, növbəti addımın başlanğıcı
  assert.equal(run.stepIndex, 1);
  assert.match(topicOf(sample.calls[3]), /XÜLASƏ-3/);
});

test("next(_, { baton }): redaktə olunmuş mətn növbəti addıma gedir, sonrakı addımlarda da qalır, hesabatda görünür", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.summarize();
  await run.next(undefined, { baton: "  MƏNİM REDAKTƏM: əsas fərziyyə  " });
  const t2 = topicOf(sample.calls.at(-1));
  assert.match(t2, /MƏNİM REDAKTƏM: əsas fərziyyə/);
  assert.doesNotMatch(t2, /XÜLASƏ-2/);
  await run.summarize();
  await run.next();
  const t3 = topicOf(sample.calls.at(-1));
  assert.match(t3, /MƏNİM REDAKTƏM/); // 1-ci addımın redaktəsi 3-cü addımda da
  assert.match(t3, /XÜLASƏ-4/); // 2-ci addım redaktəsiz: xülasə
  const rep = run.report();
  assert.equal(rep.steps[0].baton, "MƏNİM REDAKTƏM: əsas fərziyyə");
  assert.equal(rep.steps[0].summary, "XÜLASƏ-2"); // orijinal xülasə də qalır
  assert.equal(rep.steps[1].baton, null);
  assert.match(rep.text, /## 1\. [^\n]+\nMƏNİM REDAKTƏM/);
  assert.deepEqual(run.completed.map((c) => c.text), ["MƏNİM REDAKTƏM: əsas fərziyyə", "XÜLASƏ-4"]);
});

test("next(_, { baton }): boş baton nəzərə alınmır; uzun baton kəsilir", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.summarize();
  await run.next(undefined, { baton: "   " });
  assert.match(topicOf(sample.calls.at(-1)), /XÜLASƏ-2/);
  assert.equal(run.report().steps[0].baton, null);
  await run.summarize();
  await run.next(undefined, { baton: "x".repeat(CHAIN_LIMITS.batonMax + 500) });
  assert.equal(run.report().steps[1].baton.length, CHAIN_LIMITS.batonMax);
});

test("hesabatda hər addımın dövr sayı; serialize/restore baton və dövrləri saxlayır", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  await run.send("bir");
  await run.send("iki");
  await run.summarize();
  await run.next(undefined, { baton: "REDAKTƏ" });
  const data = JSON.parse(JSON.stringify(run.serialize()));
  const back = restoreChainRun({ bundle, chains, sample, data });
  const rep = back.report();
  assert.equal(rep.steps[0].rounds, 3);
  assert.equal(rep.steps[0].baton, "REDAKTƏ");
  assert.equal(rep.steps[1].rounds, 1);
  await back.summarize();
  await back.next();
  assert.match(topicOf(sample.calls.at(-1)), /REDAKTƏ/);
});

test("summarize(): uğursuz olarsa vəziyyət dəyişmir; sonuncu addımda da işləyir", async () => {
  const sample = fakeSample({ failOn: [2] });
  const run = mk(sample);
  await run.start();
  await assert.rejects(run.summarize(), { code: "rate_limited" });
  assert.equal(run.summaryFresh, false);
  assert.equal(run.busy, false);
  await run.summarize();
  assert.equal(run.summaryFresh, true);
});

test("setSettings(): cari və sonrakı addımlara keçir", async () => {
  const sample = fakeSample();
  const run = mk(sample);
  await run.start();
  run.setSettings({ intensity: "hard", length: "long" });
  assert.equal(run.session.settings.intensity, "hard");
  await run.summarize();
  await run.next();
  assert.equal(run.session.settings.intensity, "hard");
  assert.equal(run.settings.length, "long");
  assert.throws(() => run.setSettings({ intensity: "yoxdur" }));
  assert.equal(run.settings.intensity, "hard");
});
