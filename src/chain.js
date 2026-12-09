// src/chain.js
// Zəncir (chain): rejimlərin ardıcıl işləməsi. Hər addım adi sessiyadır (engine.js),
// addımlar arasında yalnız əvvəlki addımın xülasəsi ("baton") ötürülür.
//
// İstifadə (artifact daxilində):
//   const chains = chainsData.chains;                  // chains/chains.json
//   const run = createChainRun({ bundle, chain: getChain(chains, "idea-chain"), topic, settings, sample });
//   await run.start({ onText });        // 1-ci addımın ilk cavabı
//   await run.send("cavabım", { onText });
//   await run.next({ onText });         // 1 əlavə sorğu (xülasə) + növbəti addımın ilk cavabı
//   // və ya iki mərhələdə (UI: istifadəçi xülasəni görüb redaktə edir):
//   const { baton } = await run.summarize({ onText });   // xülasə, addım dəyişmir
//   await run.next({ onText }, { baton: editedText });   // redaktə olunmuş mətn növbəti addıma gedir
//   await run.finish();                 // sonuncu addımın xülasəsi
//   run.report();                       // { steps: [...], text }  (əlavə sorğu yoxdur)
//   db-yə: run.serialize();  bərpa: restoreChainRun({ bundle, chains, sample, data })
//
// Qayda (engine.js ilə eyni): xəta olarsa vəziyyət dəyişmir. next() iki mərhələlidir:
// xülasə alınandan sonra növbəti addım uğursuz olarsa, təkrar cəhd xülasəni yenidən istəmir.

import { createSession, restoreSession, engineError, LIMITS, parseWrapUp } from "./engine.js";

// Xülasənin əsas mətni: <coach>, <next>, <map> blokları və <stage> işarəsi istifadəçi üçündür,
// növbəti addıma (baton) və hesabat mətninə düşmür. steps[].summary xam qalır (UI özü ayırır).
const summaryBody = (s) => parseWrapUp(s ?? "").body;

export const CHAIN_LIMITS = Object.freeze({
  minSteps: 2,
  maxSteps: 6,
  handoffMin: 40,
  handoffMax: 600,
  labelMax: 30,
  hintMax: 100,
  exampleMax: 120,
  originalTopicChars: 2000, // növbəti addımın mövzusunda ilkin mövzunun üst həddi
  olderSummaryChars: 500, //   köhnə addımların xülasəsi üçün üst hədd
  batonMax: 4000, //            istifadəçinin redaktə etdiyi baton üçün üst hədd
});

const roundsOf = (messages) => (messages ?? []).filter((m) => m?.role === "assistant").length;
// Bitmiş addımın növbəti addımlara gedən mətni: istifadəçinin redaktəsi, yoxdursa xülasənin əsas mətni
const batonOf = (c) => (typeof c.baton === "string" && c.baton.trim() ? c.baton : summaryBody(c.data?.summary));

const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function listOf(data) {
  return Array.isArray(data) ? data : data?.chains;
}

/** chains.json (və ya massiv) üçün doğrulama. Xətaların siyahısını qaytarır (boşdursa, düzgündür). */
export function validateChains(bundle, data) {
  const list = listOf(data);
  if (!Array.isArray(list) || list.length === 0) return ["chains massivi yoxdur və ya boşdur"];
  const errors = [];
  const need = (cond, msg) => {
    if (!cond) errors.push(msg);
  };
  const str = (v) => typeof v === "string" && v.trim().length > 0;
  const seen = new Set();

  for (const [ci, c] of list.entries()) {
    const at = `[${c?.id ?? `#${ci}`}]`;
    need(str(c?.id) && ID_RE.test(c.id), `${at} id kiçik hərf, rəqəm və tire olmalıdır`);
    need(!seen.has(c?.id), `${at} id təkrarlanır`);
    seen.add(c?.id);
    need(str(c?.name?.az) && str(c?.name?.en), `${at} name.az və name.en lazımdır`);
    for (const f of ["tagline", "when", "gain", "inputLabel", "inputPlaceholder", "example"]) {
      need(str(c?.[f]?.az), `${at} ${f}.az yoxdur`);
    }
    need((c?.example?.az ?? "").length <= CHAIN_LIMITS.exampleMax, `${at} example.az çox uzundur`);

    const steps = c?.steps;
    if (!Array.isArray(steps)) {
      errors.push(`${at} steps massiv deyil`);
      continue;
    }
    need(
      steps.length >= CHAIN_LIMITS.minSteps && steps.length <= CHAIN_LIMITS.maxSteps,
      `${at} addım sayı ${CHAIN_LIMITS.minSteps}-${CHAIN_LIMITS.maxSteps} arasında olmalıdır`,
    );
    const modes = new Set();
    for (const [si, s] of steps.entries()) {
      const sat = `${at} addım ${si + 1}`;
      need(Boolean(bundle?.modes?.[s?.mode]), `${sat}: naməlum rejim "${s?.mode}"`);
      need(!modes.has(s?.mode), `${sat}: rejim zəncirdə təkrarlanır (${s?.mode})`);
      modes.add(s?.mode);
      need(str(s?.label?.az) && s.label.az.length <= CHAIN_LIMITS.labelMax, `${sat}: label.az yoxdur və ya ${CHAIN_LIMITS.labelMax} simvoldan uzundur`);
      need(str(s?.hint?.az) && s.hint.az.length <= CHAIN_LIMITS.hintMax, `${sat}: hint.az yoxdur və ya ${CHAIN_LIMITS.hintMax} simvoldan uzundur`);
      if (si === 0) {
        need(s?.handoff == null, `${sat}: ilk addımda handoff olmamalıdır`);
      } else {
        need(
          str(s?.handoff) && s.handoff.length >= CHAIN_LIMITS.handoffMin && s.handoff.length <= CHAIN_LIMITS.handoffMax,
          `${sat}: handoff (ingiliscə) ${CHAIN_LIMITS.handoffMin}-${CHAIN_LIMITS.handoffMax} simvol olmalıdır`,
        );
      }
    }
  }
  return errors;
}

export function listChains(data) {
  return [...(listOf(data) ?? [])];
}

export function getChain(data, id) {
  const c = listOf(data)?.find((x) => x.id === id);
  if (!c) throw engineError("unknown_chain", `Naməlum zəncir: ${id}`);
  return c;
}

/** Yalnız istifadəçi dövrləri olmadan minimum sorğu sayı: hər addımın başlanğıcı + hər xülasə. */
export function chainCostFloor(chain) {
  return chain.steps.length * 2;
}

function clip(s, n) {
  const t = String(s);
  if (t.length <= n) return t;
  return t.slice(0, Math.max(0, n - 1)).trimEnd() + "…";
}

/**
 * Növbəti addımın mövzu mətni: ilkin mövzu + əvvəlki xülasələr + handoff.
 * Nəticə həmişə maxChars-dan uzun olmur. Ən yeni xülasə üstünlük alır,
 * köhnələr ümumi büdcənin ən çoxu 40%-ni tutur.
 * batons: [{ name: "Socratic", summary: "..." }, ...]  (xronoloji sıra)
 */
export function buildStepTopic({ originalTopic, batons, handoff, maxChars = LIMITS.maxTopicChars }) {
  const original = clip(String(originalTopic ?? "").trim(), CHAIN_LIMITS.originalTopicChars);
  const intro = "This session is one step in a chain of modes. The earlier steps are finished; do not repeat them.";
  const head = `${intro}\n\nORIGINAL TOPIC:\n${original}`;
  const tail = `WHAT TO DO IN THIS STEP:\n${String(handoff ?? "").trim()}`;
  const label = "PREVIOUS STEPS (summaries written for the person's notes):";
  const fixed = head.length + tail.length + label.length + 12;
  if (fixed >= maxChars) throw engineError("topic_too_long", "Zəncir mövzusu limitə sığmır");

  const list = (batons ?? []).filter((b) => String(b?.summary ?? "").trim());
  let body = "";
  if (list.length) {
    const headings = list.map((b, i) => `[Step ${i + 1}: ${b.name}]\n`);
    const headingChars = headings.reduce((n, h) => n + h.length + 2, 0);
    const room = Math.max(0, maxChars - fixed - headingChars);
    const older = list.slice(0, -1);
    const olderEach = older.length
      ? Math.min(CHAIN_LIMITS.olderSummaryChars, Math.floor((room * 0.4) / older.length))
      : 0;
    const olderTexts = older.map((b) => clip(String(b.summary).trim(), olderEach));
    const used = olderTexts.reduce((n, t) => n + t.length, 0);
    const newest = clip(String(list[list.length - 1].summary).trim(), Math.max(0, room - used));
    const texts = [...olderTexts, newest];
    body = list.map((b, i) => `${headings[i]}${texts[i]}`).join("\n\n");
  }

  const parts = [head];
  if (body) parts.push(`${label}\n${body}`);
  parts.push(tail);
  return parts.join("\n\n");
}

/**
 * Zəncir icrası. Opsiyalar: { bundle, chain, sample, topic, settings, maxChars?, maxTopicChars?, maxMessageChars? }
 * Bərpa üçün restoreChainRun-dan istifadə et.
 */
export function createChainRun(opts) {
  const { bundle, chain, sample } = opts;
  if (!chain?.steps?.length) throw engineError("bad_chain", "Zəncir tapılmadı");
  const errors = validateChains(bundle, [chain]);
  if (errors.length) throw engineError("bad_chain", `Zəncir düzgün deyil: ${errors.join("; ")}`);
  if (typeof sample !== "function") throw engineError("no_sample", "sample capability yoxdur");

  const restore = opts.restore ?? null;
  const topic = String(restore?.topic ?? opts.topic ?? "").trim();
  if (!topic) throw engineError("empty_topic", "Mövzu boşdur");
  const settings = { ...(restore?.settings ?? opts.settings ?? {}) };
  const maxTopicChars = opts.maxTopicChars ?? LIMITS.maxTopicChars;
  const sessionOpts = { maxTopicChars };
  if (opts.maxChars != null) sessionOpts.maxChars = opts.maxChars;
  if (opts.maxMessageChars != null) sessionOpts.maxMessageChars = opts.maxMessageChars;

  const last = chain.steps.length - 1;
  let completed = restore ? restore.completed.map((c) => structuredClone(c)) : []; // [{ index, modeId, data, baton, rounds }]
  let index = restore ? restore.index : -1;
  let summaryFresh = restore ? Boolean(restore.summaryFresh) : false;
  let finished = restore ? Boolean(restore.finished) : false;
  let working = false;
  let current = restore?.current
    ? restoreSession({ bundle, sample, data: restore.current, ...sessionOpts })
    : null;

  const modeName = (id) => bundle.modes[id].name.en;

  function makeSession(i, stepTopic) {
    return createSession({
      bundle,
      modeId: chain.steps[i].mode,
      topic: stepTopic,
      settings,
      sample,
      ...sessionOpts,
    });
  }

  function requireCurrent() {
    if (!current) throw engineError("not_started", "Zəncir hələ başlamayıb");
    if (finished) throw engineError("finished", "Zəncir bitib");
  }

  function guard() {
    if (working || current?.busy) throw engineError("busy", "Sorğu artıq gedir");
  }

  async function ensureSummary(callOpts) {
    if (!summaryFresh) {
      await current.wrapUp(callOpts);
      summaryFresh = true;
    }
  }

  const run = {
    chain,
    topic,
    get settings() {
      return { ...settings };
    },
    get stepIndex() {
      return index;
    },
    get step() {
      return index >= 0 ? chain.steps[index] : null;
    },
    get session() {
      return current;
    },
    get isLast() {
      return index === last;
    },
    get canNext() {
      return Boolean(current) && !finished && index < last && !working && !current.busy;
    },
    get finished() {
      return finished;
    },
    get busy() {
      return working || Boolean(current?.busy);
    },
    /** Hazırkı xülasə cari mesajlara uyğundur? (uyğundursa, next/finish əlavə sorğu göndərmir) */
    get summaryFresh() {
      return summaryFresh;
    },
    /** Bitmiş addımlar (UI: addım siyahısında xülasəyə baxmaq üçün) */
    get completed() {
      return completed.map((c) => ({ index: c.index, modeId: c.modeId, label: chain.steps[c.index].label.az, summary: c.data?.summary ?? "", baton: c.baton ?? null, text: batonOf(c) }));
    },
    /** UI üçün addım vəziyyətləri: done | current | pending */
    get status() {
      return chain.steps.map((s, i) => ({
        index: i,
        modeId: s.mode,
        label: s.label.az,
        state: i < index || (finished && i === index) ? "done" : i === index ? "current" : "pending",
      }));
    },

    /** 1-ci addımın ilk cavabı. */
    async start(callOpts) {
      if (current) throw engineError("already_started", "Zəncir artıq başlayıb");
      guard();
      const s = makeSession(0, topic);
      working = true;
      try {
        const r = await s.start(callOpts);
        current = s;
        index = 0;
        summaryFresh = false;
        return r;
      } finally {
        working = false;
      }
    },

    async send(text, callOpts) {
      requireCurrent();
      guard();
      const r = await current.send(text, callOpts);
      summaryFresh = false;
      return r;
    },

    async regenerate(callOpts) {
      requireCurrent();
      guard();
      const r = await current.regenerate(callOpts);
      summaryFresh = false;
      return r;
    },

    undo() {
      requireCurrent();
      guard();
      const text = current.undo();
      summaryFresh = false;
      return text;
    },

    /** Ayar dəyişikliyi cari addıma və sonrakı addımlara keçir. Xəta olarsa heç nə dəyişmir. */
    setSettings(patch = {}) {
      guard();
      if (current) current.setSettings(patch);
      for (const [k, v] of Object.entries(patch)) settings[k] = v;
      return { ...settings };
    },

    /**
     * Cari addımın xülasəsi (lazım olarsa 1 sorğu); addım dəyişmir. Keçid ekranı üçün:
     * istifadəçi baton-u görür, redaktə edir və next(callOpts, { baton }) ilə davam edir.
     */
    async summarize(callOpts) {
      requireCurrent();
      guard();
      working = true;
      try {
        await ensureSummary(callOpts);
        return { summary: current.summary, baton: summaryBody(current.summary) };
      } finally {
        working = false;
      }
    },

    /**
     * Cari addımı xülasə ilə bağlayır və növbəti addımı başladır. Nəticə: növbəti addımın ilk cavabı.
     * { baton }: istifadəçinin redaktə etdiyi mətn; boşdursa xülasənin əsas mətni ötürülür.
     */
    async next(callOpts, { baton } = {}) {
      requireCurrent();
      if (index >= last) throw engineError("no_next_step", "Bu, sonuncu addımdır; finish() çağır");
      guard();
      const edited = typeof baton === "string" && baton.trim() ? clip(baton.trim(), CHAIN_LIMITS.batonMax) : null;
      working = true;
      try {
        await ensureSummary(callOpts);
        const nextIndex = index + 1;
        const batons = [
          ...completed.map((c) => ({ name: modeName(c.modeId), summary: batonOf(c) })),
          { name: modeName(current.modeId), summary: edited ?? summaryBody(current.summary) },
        ];
        const stepTopic = buildStepTopic({
          originalTopic: topic,
          batons,
          handoff: chain.steps[nextIndex].handoff,
          maxChars: maxTopicChars,
        });
        const s = makeSession(nextIndex, stepTopic);
        const r = await s.start(callOpts);
        completed.push({ index, modeId: current.modeId, data: current.serialize(), baton: edited, rounds: roundsOf(current.messages) });
        current = s;
        index = nextIndex;
        summaryFresh = false;
        return r;
      } finally {
        working = false;
      }
    },

    /** Zənciri bitirir (sonuncu addımın xülasəsi lazım olarsa 1 sorğu). */
    async finish(callOpts) {
      if (!current) throw engineError("not_started", "Zəncir hələ başlamayıb");
      if (finished) return run.report();
      guard();
      working = true;
      try {
        await ensureSummary(callOpts);
        finished = true;
        return run.report();
      } finally {
        working = false;
      }
    },

    /** Addımların xülasələri (əlavə sorğu yoxdur). Cari addımın xülasəsi köhnə ola bilər: stale: true. */
    report() {
      const steps = completed.map((c) => ({
        index: c.index,
        modeId: c.modeId,
        label: chain.steps[c.index].label.az,
        summary: c.data.summary ?? "",
        baton: c.baton ?? null,
        rounds: Number.isFinite(c.rounds) ? c.rounds : roundsOf(c.data?.messages),
        stale: false,
      }));
      if (current) {
        steps.push({
          index,
          modeId: current.modeId,
          label: chain.steps[index].label.az,
          summary: current.summary ?? "",
          baton: null,
          rounds: roundsOf(current.messages),
          stale: Boolean(current.summary) && !summaryFresh,
        });
      }
      const text = [
        `# ${chain.name.az}`,
        `${chain.inputLabel.az}: ${topic}`,
        ...steps.map((s) => `## ${s.index + 1}. ${s.label}\n${s.baton || summaryBody(s.summary) || "(xülasə yoxdur)"}`),
      ].join("\n\n");
      return { chainId: chain.id, topic, steps, text, finished };
    },

    serialize() {
      return {
        v: 1,
        chainId: chain.id,
        topic,
        settings: { ...settings },
        index,
        completed: completed.map((c) => structuredClone(c)),
        current: current ? current.serialize() : null,
        summaryFresh,
        finished,
      };
    },
  };
  return run;
}

/** serialize() nəticəsindən zənciri bərpa edir. chains: chains.json məzmunu və ya massiv. */
export function restoreChainRun({ bundle, chains, sample, data, ...rest }) {
  const chain = getChain(chains, data.chainId);
  return createChainRun({ bundle, chain, sample, restore: data, ...rest });
}
