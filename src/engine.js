// src/engine.js
// UI-dən asılı olmayan nüvə: prompt yığımı, sessiya, tarixçə, xəta təsnifatı, çoxsəsli parse.
// Brauzerdə (artifact) və Node-da işləyir; asılılıq yoxdur.
//
// İstifadə (artifact daxilində):
//   const sample = await claude.use("sample");     // null → AI funksiyalarını gizlət
//   const s = createSession({ bundle, modeId: "socratic", topic, settings: { intensity: "gentle" }, sample });
//   await s.start({ onText: ({ text }) => render(text) });   // ilk cavab
//   await s.send("mənim cavabım", { onText });               // növbəti dövr
//   await s.wrapUp();                                        // xülasə → s.summary
//   const saved = s.serialize();  // db-yə yaz;  restoreSession({ bundle, sample, data: saved })
//
// Qayda: xəta olarsa sessiyanın vəziyyəti dəyişmir (istifadəçi mesajı əlavə olunmur),
// UI qaralamanı saxlayıb təkrar cəhd verə bilər. `err.text` varsa, yarımçıq cavabdır.

/** Ayarlar pəncərəsindəki model siyahısı. Yeni model = bir sətir. */
export const MODELS = Object.freeze([
  { id: "claude-opus-5-5", label: "Opus 5.5" },
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Haiku 5.5" },
]);

/** Hər yeni söhbət bu modellə başlayır (design/decisions.md K1). Avto (rejimin modelTier-i) yoxdur. */
export const DEFAULT_MODEL = "claude-sonnet-5-5";

export const DEFAULTS = Object.freeze({
  intensity: "standard", // gentle | standard | hard
  length: "short", //       short | normal | long
  language: "az", //        bundle.common.languages açarı
  model: DEFAULT_MODEL, //  MODELS-dən id; null (köhnə saxlanmış "Avto") da DEFAULT_MODEL olur
  effort: null, //          null = Avto; low | medium | high
});

export const EFFORTS = Object.freeze(["low", "medium", "high"]);

export const LIMITS = Object.freeze({
  maxChars: 24000, //       sample-a göndərilən tarixçənin yuxarı həddi (simvol)
  maxTopicChars: 6000,
  maxMessageChars: 6000,
});

export function engineError(code, message) {
  const e = new Error(message);
  e.code = code;
  return e;
}

function getMode(bundle, modeId) {
  const mode = bundle?.modes?.[modeId];
  if (!mode) throw engineError("unknown_mode", `Naməlum rejim: ${modeId}`);
  return mode;
}

function mergeSettings(s = {}) {
  const out = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS)) if (s[k] != null) out[k] = s[k];
  return out;
}

function languageName(bundle, code) {
  return bundle.common.languages?.[code] ?? code;
}

/** Rejimləri bundle-dakı sıra ilə qaytarır. */
export function listModes(bundle) {
  return bundle.order.map((id) => bundle.modes[id]);
}

/** Kateqoriyalar üzrə qruplaşdırılmış rejimlər: [{ id, name, modes: [...] }] */
export function modesByCategory(bundle) {
  const all = listModes(bundle);
  return bundle.categories.map((c) => ({ ...c, modes: all.filter((m) => m.category === c.id) }));
}

/** Təlimat mətni (user mesajının birinci hissəsi). */
export function buildInstructions(bundle, modeId, settings = {}) {
  const mode = getMode(bundle, modeId);
  const s = mergeSettings(settings);
  const c = bundle.common;
  // Rejim tonu kilidləyə bilər (frontmatter: fixed.intensity), onda istifadəçi ayarı nəzərə alınmır
  const intensity = c.intensity?.[mode.fixed?.intensity ?? s.intensity];
  const length = c.length?.[s.length];
  if (!intensity) throw engineError("bad_setting", `Naməlum intensivlik: ${s.intensity}`);
  if (!length) throw engineError("bad_setting", `Naməlum uzunluq: ${s.length}`);
  if (s.effort != null && !EFFORTS.includes(s.effort)) throw engineError("bad_setting", `Naməlum effort: ${s.effort}`);
  if (s.model != null && (typeof s.model !== "string" || !s.model.trim())) throw engineError("bad_setting", "Model boş ola bilməz");
  const stages = mode.stages?.length && c.stageFormat ? c.stageFormat.replace("{STAGES}", mode.stages.map((st, i) => `${i + 1}. ${st.en}`).join("\n")) : null;
  return [
    c.preamble,
    `MODE: ${mode.name.en}\n${mode.prompt}`,
    stages,
    mode.secret ? c.secretFormat : null,
    mode.multiVoice ? c.voiceFormat : null,
    `SETTINGS\n- ${intensity}\n- ${length}\n- Reply language: ${languageName(bundle, s.language)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Sessiyanın birinci user mesajı: təlimat + mövzu. */
export function buildFirstMessage(bundle, modeId, topic, settings = {}) {
  const t = String(topic ?? "").trim();
  if (!t) throw engineError("empty_topic", "Mövzu boşdur");
  return `${buildInstructions(bundle, modeId, settings)}\n\n<topic>\n${t}\n</topic>\n\nBegin the session now.`;
}

/** Sessiyanı bitirən xülasə sorğusu. */
export function buildWrapUpPrompt(bundle, modeId, settings = {}) {
  const mode = getMode(bundle, modeId);
  const s = mergeSettings(settings);
  const tail = bundle.common.wrapUpTail ? `\n\n${bundle.common.wrapUpTail}` : "";
  const map = mode.map?.guide && bundle.common.mapFormat ? `\n\n${bundle.common.mapFormat}\n${mode.map.guide}` : "";
  return `${bundle.common.wrapUpPreamble}\n${mode.wrapUp}${tail}${map}\n\nReply language: ${languageName(bundle, s.language)}.`;
}

// Axın zamanı sonda yarımçıq qalmış <coach ...> / <next> / <map> / <stage> / <secret> açılışını gizlədir.
// Atributlar (boşluqdan sonrakı hissə) yalnız tam teq adından sonra: "x < y" və "a <s b" adi mətndir.
const PARTIAL_WRAP_TAG = /<\/?(?:c|co|coa|coac|n|ne|nex|m|ma|s|st|sta|stag|se|sec|secr|secre|(?:coach|next|map|stage|secret)(?:\s[^>]*)?)?$/i;

// Mərhələ işarəsi: <stage n="2"/> (modelin cavabının sonunda; ekranda göstərilmir)
const STAGE_TAG = /<stage\b[^>]*?\bn\s*=\s*["']?(\d{1,2})["']?[^>]*>(?:\s*<\/stage>)?/gi;
const PARTIAL_HIDDEN = /<\/?(?:s|st|sta|stag|se|sec|secr|secre|(?:stage|secret)(?:\s[^>]*)?)?$/i;

// Gizli qeyd: <secret>…</secret> (yalnız `secret: true` rejimlərdə, ilk cavabda). Ekranda göstərilmir,
// amma tarixçədə qalır: model hər dövrdə onu görür və ona sadiq qalır. Xülasədə açıq mətnlə açılır.
const SECRET_BLOCK = /<secret>[\s\S]*?<\/secret>/gi;
const SECRET_OPEN = /<secret>/i;

function stripSecret(text, streaming) {
  let out = text.replace(SECRET_BLOCK, "");
  const open = SECRET_OPEN.exec(out);
  if (open) {
    // Bağlanmamış blok: axında sona qədər gizlət; bitmiş mətndə (model </secret>-i unudubsa) ilk boş sətrə qədər
    const rest = out.slice(open.index);
    const cut = streaming ? -1 : rest.search(/\n\s*\n/);
    out = out.slice(0, open.index) + (cut < 0 ? "" : rest.slice(cut));
  }
  return out === text ? out : out.replace(/^\s+/, "");
}

/**
 * Cavab mətnindən gizli işarələri ayırır: { text, stage: N | null }.
 * Mərhələ işarəsi (<stage n="K"/>) və gizli qeyd (<secret>…</secret>) ekranda göstərilmir.
 * streaming=true olanda sonda yarımçıq "<sta..." / "<sec..." da gizlənir (bitmiş mətndə adi "<" toxunulmur).
 */
export function splitStage(text, { streaming = false } = {}) {
  let stage = null;
  let out = stripSecret(String(text ?? ""), streaming).replace(STAGE_TAG, (_, n) => {
    stage = Number(n);
    return "";
  });
  if (streaming) out = out.replace(PARTIAL_HIDDEN, "");
  return { text: out.trimEnd(), stage };
}

/** Son işarəli assistant mesajındakı mərhələ (1..count); işarə heç yoxdursa null. */
export function currentStage(messages, count) {
  if (!(count > 0)) return null;
  for (let i = (messages?.length ?? 0) - 1; i >= 0; i--) {
    const m = messages[i];
    if (m?.role !== "assistant") continue;
    const { stage } = splitStage(m.content);
    if (stage != null) return Math.min(Math.max(stage, 1), count);
  }
  return null;
}

const MAP_STATUS = { held: "held", answered: "held", closed: "held", open: "open", conceded: "conceded", accepted: "conceded" };
const MAP_LINE = /^\s*(?:[-*•]\s*)?(root|branch|reply|status|unresolved|end)\s*:\s*(.*)$/i;

// <map> içi: "root: …", "branch: …", "reply: …", "status: held|open|conceded", "unresolved: …", "end: …"
function parseMap(inner) {
  const map = { root: null, branches: [], unresolved: [], end: null };
  for (const raw of inner.split("\n")) {
    const m = MAP_LINE.exec(raw);
    if (!m || !m[2].trim()) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    const last = map.branches.at(-1);
    if (key === "root") map.root ??= val;
    else if (key === "branch") map.branches.push({ text: val, reply: null, status: null });
    else if (key === "reply" && last) last.reply ??= val;
    else if (key === "status" && last) last.status = MAP_STATUS[val.toLowerCase().replace(/[^a-z]/g, "")] ?? last.status;
    else if (key === "unresolved") map.unresolved.push(val);
    else if (key === "end") map.end ??= val;
  }
  map.branches = map.branches.slice(0, 8);
  map.unresolved = map.unresolved.slice(0, 5);
  return map.root || map.branches.length ? map : null;
}

/**
 * Xülasə cavabını hissələrə ayırır (wrapUpTail + mapFormat):
 *   { body, coach: { scores: { clarity, evidence, logic }, plus, minus, tip } | null, next: [sual],
 *     map: { root, branches: [{ text, reply, status: held|open|conceded|null }], unresolved: [], end } | null }
 * Bloklar yoxdursa (köhnə xülasələr) bütün mətn body-dir. Axın zamanı yarımçıq bloklar da işləyir.
 */
export function parseWrapUp(text) {
  // Gizli qeyd xülasədə açılır: teq atılır, məzmun qalır
  let src = String(text ?? "").replace(STAGE_TAG, "").replace(/<\/?secret>/gi, "");
  let coach = null;
  let next = [];
  let map = null;
  const mm = /<map>([\s\S]*?)(?:<\/map>|$)/i.exec(src);
  if (mm) {
    map = parseMap(mm[1]);
    src = src.slice(0, mm.index) + src.slice(mm.index + mm[0].length);
  }
  const cm = /<coach\b([^>]*)>([\s\S]*?)(?:<\/coach>|$)/i.exec(src);
  if (cm) {
    const score = (k) => {
      const m = new RegExp(`${k}\\s*=\\s*["']?([1-5])\\b`, "i").exec(cm[1]);
      return m ? Number(m[1]) : null;
    };
    const lines = cm[2].split("\n").map((l) => l.trim()).filter(Boolean);
    const pick = (...marks) => {
      const l = lines.find((x) => marks.some((mk) => x.startsWith(mk)));
      return l ? l.slice(1).trim() || null : null;
    };
    const c = {
      scores: { clarity: score("clarity"), evidence: score("evidence"), logic: score("logic") },
      plus: pick("+"),
      minus: pick("-", "−", "–"),
      tip: pick(">", "→"),
    };
    if (c.plus || c.minus || c.tip || Object.values(c.scores).some((v) => v != null)) coach = c;
    src = src.slice(0, cm.index) + src.slice(cm.index + cm[0].length);
  }
  const nm = /<next>([\s\S]*?)(?:<\/next>|$)/i.exec(src);
  if (nm) {
    next = nm[1]
      .split("\n")
      .map((l) => l.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 5);
    src = src.slice(0, nm.index) + src.slice(nm.index + nm[0].length);
  }
  return { body: src.replace(PARTIAL_WRAP_TAG, "").trim(), coach, next, map };
}

/**
 * db-yə yazmaq üçün yığcam sessiya: birinci mesaj (təlimat) atılır, bərpada yenidən qurulur.
 * Artıq yığcamdırsa olduğu kimi qalır (bərpa olunmuş zəncirin bitmiş addımları təkrar yazılanda mesaj itməsin).
 */
export function compactData(data) {
  const messages = data.messages ?? [];
  return { ...data, compact: true, messages: data.compact ? [...messages] : messages.slice(1) };
}

/**
 * Tarixçə maxChars-dan uzundursa ən köhnə (assistant, user) cütlərini atır.
 * Birinci mesaj (təlimat + mövzu) həmişə qalır; rollar növbələşməyə davam edir.
 */
export function trimForSend(messages, maxChars = LIMITS.maxChars) {
  const total = (arr) => arr.reduce((n, m) => n + m.content.length, 0);
  const list = messages.map((m) => ({ ...m }));
  let dropped = 0;
  const secrets = []; // atılan cavablardakı gizli qeyd itməməlidir (model ona sadiq qalmalıdır)
  while (list.length > 3 && total(list) > maxChars) {
    for (const m of list.slice(1, 3)) if (m.role === "assistant") secrets.push(...(m.content.match(SECRET_BLOCK) ?? []));
    list.splice(1, 2);
    dropped += 2;
  }
  if (dropped > 0) {
    const keep = secrets.length
      ? `\n\nYour hidden notes from the omitted turns (still binding; the person cannot see them):\n${secrets.join("\n")}`
      : "";
    list[0] = {
      ...list[0],
      content: `${list[0].content}\n\n(Note: the earliest turns of this session were omitted to save space. Continue from the most recent turns.)${keep}`,
    };
  }
  return { messages: list, trimmed: dropped > 0 };
}

// Axın zamanı yarımçıq qalmış teq hissəsini gizlədir: "<", "</vo", '<voice name="Ka'
const PARTIAL_TAG = /<\/?(?:(?:v|vo|voi|voic|voice)(?:\s[^>]*)?)?$/;

/**
 * <voice name="Ad">...</voice> teqlərini ayırır.
 * Qaytarır: [{ name: string|null, text, done }]. done=false → hələ axındadır.
 */
export function parseVoices(text) {
  const src = String(text ?? "");
  const out = [];
  const re = /<voice\s+name="([^"]*)"\s*>([\s\S]*?)(?:<\/voice>|$)/g;
  let last = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    const before = src.slice(last, m.index).trim();
    if (before) out.push({ name: null, text: before, done: true });
    const done = m[0].endsWith("</voice>");
    const body = done ? m[2] : m[2].replace(PARTIAL_TAG, "");
    out.push({ name: m[1], text: body.trim(), done });
    last = re.lastIndex;
    if (m[0].length === 0) re.lastIndex++;
  }
  const tail = src.slice(last).replace(PARTIAL_TAG, "").trim();
  if (tail) out.push({ name: null, text: tail, done: true });
  return out;
}

/** sample xətasını UI üçün sadə növə çevirir. */
export function classifyError(err) {
  const code = err?.code;
  if (code === "not_granted") return "consent";
  if (code === "rate_limited") return "rate_limit";
  if (code === "busy") return "busy";
  if (code === "aborted" || err?.name === "AbortError") return "aborted";
  return "other";
}

/**
 * Sessiya yaradır. Yeni sessiya üçün `topic`, bərpa üçün `messages` (və `summary`) ver.
 * sample: claude.use("sample") nəticəsi (funksiya).
 */
export function createSession(opts) {
  const { bundle, modeId, sample } = opts;
  const mode = getMode(bundle, modeId);
  let settings = mergeSettings(opts.settings);
  const maxChars = opts.maxChars ?? LIMITS.maxChars;
  const maxTopicChars = opts.maxTopicChars ?? LIMITS.maxTopicChars;
  const maxMessageChars = opts.maxMessageChars ?? LIMITS.maxMessageChars;
  if (typeof sample !== "function") throw engineError("no_sample", "sample capability yoxdur");
  // Ayarlar yoxlanılsın (naməlum dəyər burada xəta versin)
  buildInstructions(bundle, modeId, settings);

  const restored = Array.isArray(opts.messages);
  const topic = String(opts.topic ?? "").trim();
  if (!restored) {
    if (!topic) throw engineError("empty_topic", "Mövzu boşdur");
    if (topic.length > maxTopicChars) throw engineError("topic_too_long", `Mövzu ${maxTopicChars} simvoldan uzundur`);
  }

  let messages = restored ? opts.messages.map((m) => ({ role: m.role, content: m.content })) : [];
  let summary = opts.summary ?? null;
  let busy = false;
  let lastTruncated = false;

  async function call(list, callOpts = {}) {
    if (busy) throw engineError("busy", "Sorğu artıq gedir");
    busy = true;
    try {
      const { messages: payload, trimmed } = trimForSend(list, maxChars);
      const sampleOpts = { cache: false, ...callOpts };
      if (mode.modelTier && sampleOpts.modelTier == null) sampleOpts.modelTier = mode.modelTier;
      // Seçilmiş model (default Sonnet) və effort (Avto deyilsə). modelTier yanında qalır: model işləməsə runtime ona qayıdır.
      if (settings.model && sampleOpts.model == null) sampleOpts.model = settings.model;
      if (settings.effort && sampleOpts.effort == null) sampleOpts.effort = settings.effort;
      const res = await sample(payload, sampleOpts);
      lastTruncated = Boolean(res?.truncated);
      return { text: String(res?.text ?? ""), truncated: lastTruncated, trimmed, modelApplied: res?.modelApplied ?? null };
    } finally {
      busy = false;
    }
  }

  const lastRole = () => messages[messages.length - 1]?.role;

  return {
    modeId,
    topic,
    get settings() {
      return { ...settings };
    },
    get messages() {
      return messages.map((m) => ({ ...m }));
    },
    get summary() {
      return summary;
    },
    get busy() {
      return busy;
    },
    get truncated() {
      return lastTruncated;
    },

    /**
     * Ayarları sessiya ortasında dəyişir (Ayarlar pəncərəsi). Yalnız verilən açarlar dəyişir;
     * null default-a qaytarır (model: DEFAULT_MODEL, effort: Avto). Növbəti çağırışdan keçərlidir. Ton/uzunluq/dil dəyişəndə
     * birinci mesaj (təlimat) yenidən qurulur, çünki sample yaddaşsızdır. Sorğu gedərkən olmaz.
     */
    setSettings(patch = {}) {
      if (busy) throw engineError("busy", "Sorğu artıq gedir");
      const next = { ...settings };
      for (const k of Object.keys(DEFAULTS)) if (k in patch) next[k] = patch[k] ?? DEFAULTS[k];
      buildInstructions(bundle, modeId, next); // yoxlama: xəta olarsa heç nə dəyişmir
      settings = next;
      if (messages.length && topic) {
        messages = [{ ...messages[0], content: buildFirstMessage(bundle, modeId, topic, settings) }, ...messages.slice(1)];
      }
      return { ...settings };
    },

    /** İlk cavab (mövzu göndərilir). */
    async start(callOpts) {
      if (messages.length) throw engineError("already_started", "Sessiya artıq başlayıb");
      const first = { role: "user", content: buildFirstMessage(bundle, modeId, topic, settings) };
      const r = await call([first], callOpts);
      messages = [first, { role: "assistant", content: r.text }];
      return r;
    },

    /** Növbəti dövr. Xəta olarsa mesaj əlavə olunmur. */
    async send(text, callOpts) {
      const t = String(text ?? "").trim();
      if (!t) throw engineError("empty_message", "Mesaj boşdur");
      if (t.length > maxMessageChars) throw engineError("message_too_long", `Mesaj ${maxMessageChars} simvoldan uzundur`);
      if (!messages.length) throw engineError("not_started", "Sessiya hələ başlamayıb");
      if (lastRole() !== "assistant") throw engineError("bad_state", "Son mesaj assistantdan olmalıdır");
      const next = [...messages, { role: "user", content: t }];
      const r = await call(next, callOpts);
      messages = [...next, { role: "assistant", content: r.text }];
      return r;
    },

    /** Son cavabı yenidən yaradır. */
    async regenerate(callOpts) {
      if (messages.length < 2 || lastRole() !== "assistant") throw engineError("bad_state", "Yenidən yaratmaq olmaz");
      const base = messages.slice(0, -1);
      const r = await call(base, callOpts);
      messages = [...base, { role: "assistant", content: r.text }];
      return r;
    },

    /** Son mübadiləni (assistant + user) geri alır; istifadəçinin mətnini qaytarır (sahəyə qaytarmaq üçün). */
    undo() {
      if (messages.length <= 2 || lastRole() !== "assistant") throw engineError("bad_state", "Geri almaq olmaz");
      const removed = messages[messages.length - 2].content;
      messages = messages.slice(0, -2);
      return removed;
    },

    /** Xülasə. messages dəyişmir; nəticə summary-də saxlanır. */
    async wrapUp(callOpts) {
      if (messages.length < 2) throw engineError("not_started", "Xülasə üçün sessiya lazımdır");
      if (lastRole() !== "assistant") throw engineError("bad_state", "Son mesaj assistantdan olmalıdır");
      const ask = { role: "user", content: buildWrapUpPrompt(bundle, modeId, settings) };
      const r = await call([...messages, ask], callOpts);
      summary = r.text;
      return r;
    },

    /** db üçün sadə obyekt. */
    serialize() {
      return {
        v: 1,
        modeId,
        topic,
        settings: { ...settings },
        messages: messages.map((m) => ({ ...m })),
        summary,
      };
    },
  };
}

/** serialize() nəticəsindən sessiyanı bərpa edir. */
export function restoreSession({ bundle, sample, data, ...rest }) {
  if (!data || !Array.isArray(data.messages)) throw engineError("bad_data", "Sessiya məlumatı düzgün deyil");
  for (const m of data.messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") throw engineError("bad_data", "Mesaj formatı düzgün deyil");
  }
  // Yığcam formada birinci mesaj (təlimat + mövzu) yenidən qurulur
  const messages = data.compact ? [{ role: "user", content: buildFirstMessage(bundle, data.modeId, data.topic, data.settings ?? {}) }, ...data.messages] : data.messages;
  return createSession({
    bundle,
    sample,
    modeId: data.modeId,
    topic: data.topic,
    settings: data.settings,
    messages,
    summary: data.summary ?? null,
    ...rest,
  });
}
