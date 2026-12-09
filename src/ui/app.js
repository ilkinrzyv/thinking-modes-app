// src/ui/app.js — Agora interfeysi.
// Build (scripts/build-app.mjs) bu faylı engine.js və richtext.js ilə bir skriptə birləşdirir;
// import/export sətirləri silinir. Qayda: model və istifadəçi mətni yalnız textContent ilə yazılır.
import { DEFAULTS, DEFAULT_MODEL, LIMITS, MODELS, EFFORTS, modesByCategory, createSession, restoreSession, parseVoices, classifyError, parseWrapUp, compactData, splitStage, currentStage } from "../engine.js";
import { listChains, getChain, chainCostFloor, createChainRun, restoreChainRun } from "../chain.js";
import { parseRich } from "../richtext.js";
import { SCORE_KEYS, computeProfile, heatLevel } from "../stats.js";

// ---------- UI mətnləri (bir yerdə; sonra dil əlavə etmək üçün) ----------
const T = {
  cat: { challenge: "Tənqid", inquiry: "İdrak", philosophy: "Fəlsəfə", creative: "Yaradıcılıq", decision: "Qərar", strategy: "Strategiya", practice: "Simulyasiya", self: "Özünüdərk" },
  when: "Nə vaxt",
  gain: "Nə alırsan",
  modesSub: (n, g, c) => `${n} rejim, ${g} qrup` + (c ? `, ${c} zəncir` : ""),
  count: (n) => `${n} rejim`,
  start: "Başla",
  sample: "Nümunə",
  sampleLabel: (m) => `${m}: nümunə söhbət`,
  sampleYou: "sən",
  sampleAi: "AI",
  resume: (m, t) => `Davam et: ${m}, “${t}”`,
  auto: "Avto",
  effort: { low: "aşağı", medium: "orta", high: "yüksək" },
  effortName: { low: "Aşağı", medium: "Orta", high: "Yüksək" },
  intensity: { gentle: "Yumşaq", standard: "Standart", hard: "Sərt" },
  length: { short: "Qısa", normal: "Orta", long: "Uzun" },
  sets: { model: "Model", effort: "Effort", intensity: "Ton", length: "Uzunluq", language: "Cavab dili" },
  hintModel: (m) => `Hər yeni söhbət ${m} ilə başlayır. Seçim yalnız bu söhbətə aiddir.`,
  chipLabel: (s) => `Model: ${s}`,
  setTitle: { model: "Model", style: "Ton və uzunluq" },
  styleLabel: (s) => `Ton və uzunluq: ${s}`,
  thinking: "Düşünür…",
  you: "sən",
  moderator: "Aparıcı",
  chips: ["Nümunə ver", "Bilmirəm"],
  cont: "Davam et",
  send: "Göndər",
  stop: "Dayandır",
  stopped: "Dayandırıldı.",
  tooLong: (n) => `Mesaj çox uzundur: ən çox ${n} simvol.`,
  trimmed: "Söhbət uzandı: ən köhnə dövrlər Claude-a göndərilmədi.",
  modelFallback: (l) => (l ? `Seçilən model işləmədi, cavabı ${l} verdi.` : "Seçilən model işləmədi, cavab avtomatik seçimlə gəldi."),
  err: {
    consent: "Claude-a müraciətə icazə verilmədi. İcazə versən, davam edərik.",
    rate_limit: "Claude limitinə çatdın. Bir az sonra yenidən cəhd et.",
    unavailable: "Bu görünüşdə AI işləmir. App-ı Claude-da aç.",
    stopped: "Dayandırıldı.",
    other: "Cavab alınmadı.",
  },
  retry: "Yenidən cəhd et",
  aiOff: "Bu görünüşdə AI işləmir: app-ı Claude-da aç.",
  rounds: (n, m) => `${n} dövr, ${m}`,
  sumWait: "Xülasə hazırlanır…",
  copy: "Köçür",
  copied: "Köçürüldü",
  copyManual: "Mətn seçildi, əl ilə köçür",
  backToSession: "Sessiyaya qayıt",
  cancel: "Ləğv et",
  // Xülasələr paneli
  libCount: (n) => (n ? `${n} xülasə` : "Hələ xülasə yoxdur"),
  libN: (n) => String(n),
  libMeta: (mode, rounds, date) => [mode, Number.isFinite(rounds) && rounds > 0 ? `${rounds} dövr` : null, date].filter(Boolean).join(", "),
  libEmpty: "Söhbəti “Bitir və xülasə” ilə bitirəndə xülasə burada, öz kateqoriyasında görünəcək.",
  libPick: "Rejim seç",
  libLoading: "Xülasələr yüklənir…",
  libSlow: "Xülasələrə hələ çatmaq olmur. Görünənlər köhnə ola bilər.",
  libOff: "Bu görünüşdə xülasələr saxlanmır: app-ı Claude-da, hesabına daxil olaraq aç.",
  libError: "Xülasələri oxumaq alınmadı. Səhifəni sonra yenidən aç.",
  libDel: "Sil",
  libDelYes: "Bəli, sil",
  libDelFail: "Silmək alınmadı. Bir az sonra yenidən cəhd et.",
  otherCat: "Digər",
  saving: "Xülasələrə əlavə olunur…",
  saved: "Xülasələrə əlavə olundu.",
  viewInLib: "Panelə bax",
  saveFail: "Xülasələrə əlavə etmək alınmadı.",
  saveFull: "Xülasə yeri doludur: paneldən köhnə xülasələri sil.",
  saveOff: "Bu görünüşdə xülasələr saxlanmır.",
  // Məşqçi rəyi, növbəti suallar
  coachTitle: "Məşqçi rəyi",
  coachPlus: "Güclü tərəf",
  coachMinus: "Zəif tərəf",
  coachTip: "Növbəti dəfə",
  score: { clarity: "Aydınlıq", evidence: "Sübut", logic: "Məntiq" },
  nextTitle: "Növbəti suallar",
  noticeBadge: "Diqqət",
  fixedSet: (label) => `Bu rejimdə həmişə: ${label}.`,
  stageAria: (i, n, name, hint) => `Mərhələ ${i}/${n}: ${name}, ${hint}. Bütün mərhələlərə bax`,
  mapTitle: "Arqument xəritəsi",
  mapRoot: "Mərkəz",
  mapBranch: "Budaq",
  mapEnd: "Nəticə",
  mapYou: "Sən",
  mapUnresolved: "Həll olunmamış",
  mapStatus: { held: "cavablandı", open: "açıq qaldı", conceded: "qəbul etdin" },
  // Statistika və axtarış
  statTotal: "söhbət",
  statWeek: "bu həftə",
  statStreak: "gün ardıcıl",
  // Profil (I1)
  profScores: "Ballar",
  profScoresN: (n) => `son ${n} xülasə`,
  profScoresEmpty: "Ballar məşqçi rəyindən gəlir: söhbəti “Bitir və xülasə” ilə bitirəndə burada görünəcək.",
  profScoresNote: "Rəqəm son 5 xülasənin ortasıdır, ox əvvəlki 5 ilə fərqdir. Xəttə toxunanda hər xülasənin balı görünür.",
  profGroups: "Qruplar",
  profActivity: "Aktivlik",
  profActivityN: "son 10 həftə",
  profActiveSum: (days, n) => (days ? `${days} gün aktiv oldun, ${n} söhbət.` : "Bu 10 həftədə hələ söhbət yoxdur."),
  heatLess: "az",
  heatMore: "çox",
  profSW: "Güclü və zəif tərəf",
  profStrong: "Ən güclü",
  profWeak: "Üzərində işlə",
  profTip: "Məşqçinin son məsləhəti",
  profEmpty: "Hələ söhbət yoxdur. İlk söhbətdən sonra irəliləyişin burada görünəcək.",
  profTable: "Ballar cədvəl kimi",
  profDate: "Tarix",
  profMode: "Rejim",
  tipChat: "söhbət",
  sparkAria: (name, n, avg) => `${name}: son ${n} xülasə, orta ${avg}. Sol və sağ oxlarla xülasələrə bax.`,
  calAria: (sum) => `Aktivlik təqvimi, son 10 həftə. ${sum} Oxlarla günlərə bax.`,
  weekday: ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"],
  weekdayShort: ["B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş.", "B."],
  noHit: "Heç nə tapılmadı.",
  // Söhbətlər paneli
  convoCount: (n) => (n ? `${n} bitməmiş söhbət` : "Bitməmiş söhbət yoxdur"),
  convoEmpty: "Xülasəsi alınmamış söhbətlər burada saxlanır. İstənilən vaxt qayıdıb davam edə bilərsən.",
  convoOpening: "Açılır…",
  convoDel: (t) => `Sil: ${t}`,
  convoAsk: "Bu söhbət silinsin?",
  convoMissing: "Bu söhbətin mətni tapılmadı.",
  // Zəncirlər (design/decisions.md H1–H5)
  wrap: "Bitir və xülasə",
  chainsTab: "Zəncirlər",
  chainsGroup: "Hazır zəncirlər",
  chainCount: (n) => `${n} zəncir`,
  chainCost: (steps, floor) => `${steps} addım · ən az ${floor} sorğu`,
  chainNext: (m) => `Növbəti addım: ${m}`,
  chainFinish: "Zənciri bitir",
  stepChipAria: (i, n, label, mode) => `Addım ${i}/${n}: ${label}, ${mode}. Bütün addımlara bax`,
  stepState: { done: "bitdi", now: "indi buradasan" },
  showSum: "xülasəyə bax",
  hideSum: "gizlət",
  hoKicker: (i, from, to) => `Addım ${i} bitdi · ${from} → ${to}`,
  hoTitle: "Növbəti addıma nə ötürülsün?",
  hoLabel: "Xülasə (redaktə edə bilərsən)",
  hoChars: (n) => `${n} simvol`,
  hoNote: (m) => `Lazımsızı sil, vacibi əlavə et. ${m} yalnız bu mətni görür.`,
  hoEmpty: "Mətn boşdur: ən azı bir cümlə yaz.",
  hoGo: (m) => `Davam et: ${m}`,
  hoBack: "Addıma qayıt",
  hoWriting: "Xülasə yazılır…",
  hoReady: (m) => `${m} xülasəsi hazırdır`,
  hoStarting: (m) => `${m} başlayır…`,
  hoFirst: "ilk cavab yazılır",
  reportMeta: (done, total) => (done < total ? `${done}/${total} addım` : `${done} addım`),
  reportTitle: (name) => `Hesabat: ${name}`,
  reportRounds: (m, n) => (n > 0 ? `${m} · ${n} dövr` : m),
  reportFull: "tam xülasə",
  reportNoSum: "Xülasə yoxdur.",
  reportEdited: "Növbəti addıma redaktə olunmuş mətn ötürüldü.",
  newChain: "Yeni zəncir",
  chainTag: "Zəncir",
  convoChainMeta: (name, i, n, date) => [`${name}`, `${i}/${n} addım`, date].filter(Boolean).join(", "),
};

// ---------- Köməkçilər ----------
const $ = (id) => document.getElementById(id);
const SVGNS = "http://www.w3.org/2000/svg";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const kid of kids.flat(3)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

function icon(id, cls) {
  const svg = document.createElementNS(SVGNS, "svg");
  if (cls) svg.setAttribute("class", cls);
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVGNS, "use");
  use.setAttribute("href", "#" + id);
  svg.append(use);
  return svg;
}

const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem("agora." + k));
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem("agora." + k, JSON.stringify(v));
    } catch {
      /* brauzer yaddaşı yoxdursa da işləyir */
    }
  },
};

const inl = (parts) => parts.map((p) => (p.bold ? h("strong", { text: p.text }) : document.createTextNode(p.text)));

function renderRich(text) {
  const frag = document.createDocumentFragment();
  for (const b of parseRich(text)) {
    if (b.type === "ul" || b.type === "ol") frag.append(h(b.type, {}, b.items.map((it) => h("li", {}, inl(it)))));
    else frag.append(h(b.type === "h" ? "h4" : "p", {}, inl(b.inlines)));
  }
  return frag;
}

// ---------- Məlumat və vəziyyət ----------
const bundle = JSON.parse($("bundle").textContent);
const groups = modesByCategory(bundle);
const chainsData = JSON.parse($("chains").textContent);
const chainList = listChains(chainsData);
const CHAINS_TAB = "chains";
const chainById = (id) => chainList.find((c) => c.id === id) ?? null;
const SCREENS = ["welcome", "modes", "topic", "session", "summary", "library", "convos", "profile", "handoff", "report"];

const SETTING_VALUES = {
  model: MODELS.map((m) => m.id),
  effort: [null, ...EFFORTS],
  intensity: Object.keys(bundle.common.intensity),
  length: Object.keys(bundle.common.length),
  language: Object.keys(bundle.common.languages),
};

function cleanSettings(raw) {
  const out = { ...DEFAULTS };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(SETTING_VALUES)) if (k in raw && SETTING_VALUES[k].includes(raw[k])) out[k] = raw[k];
  }
  return out;
}

const state = {
  screen: null,
  cat: groups[0].id,
  modeId: null,
  topicDraft: "",
  switchTopic: null,
  settings: { ...cleanSettings(store.get("settings")), model: DEFAULT_MODEL }, // model yadda saxlanmır (K1)
  session: null,
  sessionId: null,
  sessionCreatedAt: 0,
  summaryRounds: null,
  libQ: "",
  saveStatus: null, // null | saving | saved | failed | full | off
  pending: null,
  error: null,
  notice: null,
  marks: new Map(),
  setFrom: null,
  // Zəncir: chain = createChainRun nəticəsi; session həmişə cari addımın sessiyasıdır (start-dan əvvəl null)
  chainPick: null, //   mövzu ekranında seçilmiş zəncirin id-si (null = adi rejim)
  chain: null,
  chainDbId: null,
  chainCreatedAt: 0,
  handoffDraft: null, // keçid ekranında redaktə olunan mətn
  stepOpen: new Set(), // addım siyahısında açılmış xülasələr
};

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);

const inSession = () => ["session", "summary", "handoff", "report"].includes(state.screen) && state.session;
// Söhbət ekranındakı rejim: sessiyanın rejimi, zəncir başlamamışdırsa ilk addımın rejimi
const viewMode = () => (state.session ? bundle.modes[state.session.modeId] : state.chain ? bundle.modes[state.chain.chain.steps[Math.max(0, state.chain.stepIndex)].mode] : null);
const modeName = (id) => bundle.modes[id]?.name.az ?? String(id ?? "");
const current = () => (inSession() ? state.session.settings : state.settings);
const labelOf = (id) => MODELS.find((m) => String(id).startsWith(m.id))?.label ?? String(id);

// ---------- Claude (sample) ----------
let samplePromise = null;
let aiOff = false;

function getSample() {
  if (!samplePromise) {
    let p = null;
    try {
      p = window.claude?.use?.("sample") ?? null;
    } catch {
      p = null;
    }
    samplePromise = Promise.resolve(p).catch(() => null);
    samplePromise.then((s) => {
      if (typeof s !== "function") {
        aiOff = true;
        refreshNotes();
      }
    });
  }
  return samplePromise;
}

const abortError = () => Object.assign(new Error("aborted"), { code: "aborted" });

function withAbort(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener("abort", onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener("abort", onAbort);
        reject(e);
      },
    );
  });
}

// Engine-ə verilən sample: real sample hazır olana qədər gözləyir (ilk çağırış kliklə başlayır).
async function sampleProxy(input, opts = {}) {
  const s = await withAbort(getSample(), opts.signal);
  if (typeof s !== "function") throw Object.assign(new Error(T.err.unavailable), { code: "unavailable" });
  return s(input, opts);
}

// ---------- Yaddaş (db): söhbətlər və xülasələr, yalnız sahibi görür ----------
// İndeks:  data/users/<id>/lists/summaries/<sessionId>  { modeId, topic, rounds, summary|null, scores, ... }
//          summary varsa → "Xülasələr" paneli, yoxdursa → "Söhbətlər" paneli (bitməmiş)
// Mətn:    data/users/<id>/lists/sessions/<sessionId>   yığcam sessiya (compactData), davam etmək üçün
const lib = { col: null, sess: null, items: [], status: "init", open: new Set(), confirm: null, busy: null, timer: null, ready: null, chain: Promise.resolve() };
const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];
const DAY = 864e5;
const summaries = () => lib.items.filter((i) => i.summary);
const convos = () => lib.items.filter((i) => !i.summary);

function fmtDate(ms) {
  const d = new Date(Number(ms));
  if (Number.isNaN(d.getTime())) return "";
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date().getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

async function useCap(name) {
  try {
    return (await window.claude?.use?.(name)) ?? null;
  } catch {
    return null;
  }
}

function initLibrary() {
  lib.ready = (async () => {
    const [db, user] = await Promise.all([useCap("db"), useCap("user")]);
    let uid = null;
    try {
      uid = user ? await user.id() : null;
    } catch {
      uid = null;
    }
    if (!db || !uid) {
      lib.status = "off";
      return refreshLibrary();
    }
    try {
      lib.col = db.collection(`data/users/${uid}/lists/summaries`);
      lib.sess = db.collection(`data/users/${uid}/lists/sessions`);
    } catch {
      lib.col = lib.sess = null;
      lib.status = "off";
      return refreshLibrary();
    }
    lib.status = "loading";
    lib.timer = setTimeout(() => {
      if (lib.status === "loading") {
        lib.status = "slow";
        refreshLibrary();
      }
    }, 10000);
    lib.col
      .orderBy("updatedAt", "desc")
      .limit(500)
      .onSnapshot(
        (snap) => {
          lib.items = snap.docs.filter((d) => d.exists).map((d) => ({ ...d.data(), id: d.id }));
          if (!snap.metadata?.fromCache) {
            clearTimeout(lib.timer);
            lib.status = "ready";
          }
          refreshLibrary();
        },
        () => {
          clearTimeout(lib.timer);
          lib.status = "error";
          refreshLibrary();
        },
      );
    refreshLibrary();
  })();
  return lib.ready;
}

function refreshLibrary() {
  renderLibCount();
  if (state.screen === "library") renderLibrary();
  else if (state.screen === "convos") renderConvos();
  else if (state.screen === "profile") renderProfile();
  else if (state.screen === "summary") renderSummaryBody();
  else if (state.screen === "report") renderReportSave();
}

function renderLibCount() {
  for (const [id, n] of [
    ["lib-count", summaries().length],
    ["convo-count", convos().length],
  ]) {
    const c = $(id);
    c.textContent = String(n);
    c.hidden = !n;
  }
  $("profile-btn").hidden = lib.status === "off" || lib.status === "init"; // db yoxdursa Profil yoxdur (I1)
}

async function withRetry(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e?.code !== "unavailable") throw e;
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    return fn();
  }
}

// Saxlama hədəfi: açıq söhbət və ya zəncir. runCall bunu sorğudan əvvəl götürür: istifadəçi başqa söhbətə
// keçəndən sonra bitən cavab da öz qeydinə yazılır, açıq söhbətin qeydinə yox.
const persistTarget = () =>
  state.chain
    ? { run: state.chain, id: state.chainDbId, createdAt: state.chainCreatedAt }
    : { s: state.session, id: state.sessionId, createdAt: state.sessionCreatedAt, summaryRounds: state.summaryRounds };

// Hər uğurlu addımdan sonra söhbət saxlanır (indeks + mətn). announce: xülasə ekranında vəziyyəti göstər.
function persistSession(announce = false, t = persistTarget()) {
  if (t.run) return persistChain(announce, t);
  const { s, id } = t;
  if (!s || !id || s.messages.length < 2) return;
  if (announce) {
    state.saveStatus = "saving";
    refreshLibrary();
  }
  const mode = bundle.modes[s.modeId];
  const rounds = s.messages.filter((m) => m.role === "assistant").length;
  const now = Date.now();
  const data = compactData(s.serialize());
  while (JSON.stringify(data).length > 200000 && data.messages.length > 2) data.messages.splice(0, 2); // sənəd həddi
  const index = {
    v: 2,
    modeId: s.modeId,
    category: mode.category,
    topic: s.topic.slice(0, 2000),
    rounds,
    summary: s.summary ?? null,
    summaryRounds: s.summary ? (t.summaryRounds ?? rounds) : null,
    scores: s.summary ? (parseWrapUp(s.summary).coach?.scores ?? null) : null,
    language: s.settings.language,
    createdAt: t.createdAt || now,
    updatedAt: now,
  };
  lib.chain = lib.chain
    .then(async () => {
      await lib.ready;
      if (!lib.col) {
        if (announce && state.sessionId === id) state.saveStatus = "off";
        return refreshLibrary();
      }
      try {
        await withRetry(() => lib.col.doc(id).set(index));
        await withRetry(() => lib.sess.doc(id).set({ ...data, updatedAt: now }));
        if (announce && state.sessionId === id) state.saveStatus = "saved";
      } catch (e) {
        if (state.sessionId === id) {
          if (announce) state.saveStatus = e?.code === "quota_exceeded" ? "full" : "failed";
          else if (e?.code === "quota_exceeded") state.notice = T.saveFull;
        }
      }
      refreshLibrary();
    })
    .catch(() => {});
}

// Zəncir: eyni kolleksiyalarda, indeksdə kind: "chain". Bitənə qədər "Söhbətlər"də, bitəndə hesabat "Xülasələr"də.
const clipText = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);
// Xülasənin əsas mətni, **qalın** işarələri olmadan (keçid ekranında redaktə və qısa göstəriş üçün)
const plainBody = (s) => parseWrapUp(s ?? "").body.replace(/\*\*(.+?)\*\*/g, "$1");
const stepText = (st) => st.baton || plainBody(st.summary);

function persistChain(announce, t) {
  const { run, id } = t;
  if (!run || !id || !run.session) return;
  if (announce) {
    state.saveStatus = "saving";
    refreshLibrary();
  }
  const rep = run.report();
  const now = Date.now();
  const raw = run.serialize();
  // Yığcam: hər addımın birinci (təlimat) mesajı atılır, bərpada yenidən qurulur
  const data = { ...raw, current: raw.current && compactData(raw.current), completed: raw.completed.map((c) => ({ ...c, data: compactData(c.data) })) };
  const size = () => JSON.stringify(data).length;
  for (const c of data.completed) if (size() > 200000) c.data.messages = []; // sənəd həddi: əvvəl bitmiş addımların söhbəti
  while (size() > 200000 && data.current?.messages.length > 2) data.current.messages.splice(0, 2);
  const index = {
    v: 2,
    kind: "chain",
    chainId: run.chain.id,
    category: "chain",
    topic: run.topic.slice(0, 2000),
    rounds: rep.steps.reduce((n, st) => n + (st.rounds || 0), 0),
    step: run.stepIndex + 1,
    steps: run.chain.steps.length,
    summary: run.finished ? rep.text : null,
    report: run.finished ? rep.steps.map((st) => ({ label: st.label, modeId: st.modeId, rounds: st.rounds, text: clipText(stepText(st), 1500) })) : null,
    scores: null,
    language: run.settings.language,
    createdAt: t.createdAt || now,
    updatedAt: now,
  };
  lib.chain = lib.chain
    .then(async () => {
      await lib.ready;
      if (!lib.col) {
        if (announce && state.chainDbId === id) state.saveStatus = "off";
        return refreshLibrary();
      }
      try {
        await withRetry(() => lib.col.doc(id).set(index));
        await withRetry(() => lib.sess.doc(id).set({ ...data, updatedAt: now }));
        if (announce && state.chainDbId === id) state.saveStatus = "saved";
      } catch (e) {
        if (state.chainDbId === id) {
          if (announce) state.saveStatus = e?.code === "quota_exceeded" ? "full" : "failed";
          else if (e?.code === "quota_exceeded") state.notice = T.saveFull;
        }
      }
      refreshLibrary();
    })
    .catch(() => {});
}

async function deleteEntry(id) {
  lib.confirm = null;
  lib.open.delete(id);
  try {
    await withRetry(() => lib.col.doc(id).delete());
    await withRetry(() => lib.sess.doc(id).delete());
  } catch {
    for (const nid of ["lib-note", "convo-note"]) {
      const note = $(nid);
      note.textContent = T.libDelFail;
      note.hidden = false;
    }
  }
  if (state.sessionId === id) state.sessionId = newId(); // açıq söhbət yenidən saxlanarsa yeni qeyd olsun
  if (state.chainDbId === id) state.chainDbId = newId();
  refreshLibrary();
}

async function copyText(text, btn, fallbackNode) {
  const label = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = T.copied;
  } catch {
    if (fallbackNode) getSelection()?.selectAllChildren(fallbackNode);
    btn.textContent = T.copyManual;
  }
  setTimeout(() => (btn.textContent = label), 2200);
}

// Arqument xəritəsi: rejimin etiketləri (modes/<id>.md: map.root/branch/end.az), yoxdursa ümumi adlar
const mapLabels = (modeId) => {
  const L = bundle.modes[modeId]?.map ?? {};
  return { root: L.root?.az ?? T.mapRoot, branch: L.branch?.az ?? T.mapBranch, end: L.end?.az ?? T.mapEnd };
};

// Ağac: mərkəz → budaqlar (sənin cavabın + status dairəsi) → həll olunmamış → nəticə. Mətn yalnız textContent.
function mapBlock(map, modeId) {
  const L = mapLabels(modeId);
  const k = (t) => h("span", { class: "am-k", text: t });
  return h(
    "section",
    { class: "amap" },
    h("h4", { text: T.mapTitle }),
    map.root ? h("div", { class: "am-root" }, k(L.root), h("p", { text: map.root })) : null,
    map.branches.length
      ? h(
          "ul",
          { class: "am-tree" },
          map.branches.map((b) =>
            h(
              "li",
              { class: "am-b" },
              k(L.branch),
              h("p", { text: b.text }),
              b.reply ? h("div", { class: "am-r" }, k(T.mapYou), h("p", { text: b.reply })) : null,
              b.status ? h("span", { class: "am-st " + b.status }, h("i", { "aria-hidden": "true" }), T.mapStatus[b.status]) : null,
            ),
          ),
        )
      : null,
    map.unresolved.length ? h("div", { class: "am-un" }, k(T.mapUnresolved), h("ul", {}, map.unresolved.map((u) => h("li", { text: u })))) : null,
    map.end ? h("div", { class: "am-end" }, k(L.end), h("p", { text: map.end })) : null,
  );
}

function plainMap(map, modeId) {
  const L = mapLabels(modeId);
  const out = [T.mapTitle];
  if (map.root) out.push(`${L.root}: ${map.root}`);
  for (const b of map.branches) {
    out.push(`- ${L.branch}: ${b.text}${b.status ? ` (${T.mapStatus[b.status]})` : ""}`);
    if (b.reply) out.push(`  ${T.mapYou}: ${b.reply}`);
  }
  if (map.unresolved.length) out.push(`${T.mapUnresolved}:`, ...map.unresolved.map((u) => `- ${u}`));
  if (map.end) out.push(`${L.end}: ${map.end}`);
  return out.join("\n");
}

// Xülasə: əsas mətn + arqument xəritəsi + məşqçi rəyi + növbəti suallar (düymələr yeni söhbət açır)
function renderSummaryContent(text, modeId) {
  const { body, coach, next, map } = parseWrapUp(text);
  const frag = document.createDocumentFragment();
  if (body) frag.append(h("div", { class: "rich" }, renderRich(body)));
  if (map) frag.append(mapBlock(map, modeId));
  if (coach) {
    const sc = coach.scores;
    const pills = SCORE_KEYS.filter((k) => sc[k] != null).map((k) => h("span", { class: "pill" }, h("b", { text: String(sc[k]) }), T.score[k]));
    const line = (mark, label, txt) => (txt ? h("p", { class: "c-line" }, h("span", { class: "mk", "aria-label": label, text: mark }), h("span", { text: txt })) : null);
    frag.append(
      h(
        "section",
        { class: "coach" },
        h("h4", { text: T.coachTitle }),
        pills.length ? h("div", { class: "pills" }, pills) : null,
        line("+", T.coachPlus, coach.plus),
        line("−", T.coachMinus, coach.minus),
        line("→", T.coachTip, coach.tip),
      ),
    );
  }
  if (next.length && bundle.modes[modeId]) {
    frag.append(
      h(
        "section",
        { class: "next" },
        h("h4", { text: T.nextTitle }),
        next.map((q) => h("button", { type: "button", class: "q", onclick: () => startFromQuestion(modeId, q) }, h("span", { text: q }), icon("i-arrow", "arrow"))),
      ),
    );
  }
  return frag;
}

function plainSummary(text, modeId) {
  const { body, coach, next, map } = parseWrapUp(text);
  const out = [body];
  if (map) out.push(plainMap(map, modeId));
  if (coach) {
    const sc = coach.scores;
    const sline = SCORE_KEYS.filter((k) => sc[k] != null)
      .map((k) => `${T.score[k]} ${sc[k]}/5`)
      .join(", ");
    out.push([T.coachTitle + (sline ? `: ${sline}` : ""), coach.plus && `+ ${coach.plus}`, coach.minus && `− ${coach.minus}`, coach.tip && `→ ${coach.tip}`].filter(Boolean).join("\n"));
  }
  if (next.length) out.push([T.nextTitle + ":", ...next.map((q) => `- ${q}`)].join("\n"));
  return out.filter(Boolean).join("\n\n");
}

function startFromQuestion(modeId, q) {
  freshModel();
  Object.assign(state, { modeId, topicDraft: q, switchTopic: null });
  go("topic");
}

// ---------- Profil (I1): rəqəmlər, ballar (üç kiçik xətt), qruplar, aktivlik, güclü və zəif tərəf ----------
// Hesab src/stats.js-dədir (computeProfile). Qrafiklər real piksel enində çəkilir; dəyər siçan, toxunuş və
// klaviatura ilə eyni ipucunda görünür, ekran oxuyucu üçün canlı sətir və gizli cədvəl var.
const prof = { data: null, active: null };
const SPARK_H = 36;
const SPARK_PX = 7;
const SPARK_PY = 6;
const fmt1 = (x) => x.toFixed(1).replace(".", ",");
const profDay = (t) => `${T.weekday[new Date(t).getDay()]}, ${fmtDate(t)}`;

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function initProfileCharts() {
  const redraw = () => state.screen === "profile" && drawSparks();
  if (typeof ResizeObserver === "function") new ResizeObserver(redraw).observe($("prof-body"));
  else window.addEventListener("resize", redraw);
  // Toxunuşla açılan ipucu qrafikdən kənara toxunanda bağlanır
  $("prof-body").addEventListener("pointerdown", (e) => {
    if (!e.target.closest?.(".spark, .cal")) hideProfTip();
  });
}

function renderProfile() {
  statusNote("prof-note");
  const body = $("prof-body");
  prof.active = null;
  if (lib.status === "off") return body.replaceChildren();
  if ((lib.status === "init" || lib.status === "loading") && !lib.items.length) return body.replaceChildren(loadingRow());
  const p = computeProfile(lib.items, { categoryOf: (i) => bundle.modes[i.modeId]?.category ?? i.category ?? null });
  prof.data = p;
  const stat = (n, l) => h("div", { class: "stat" }, h("span", { class: "n", text: String(n) }), h("span", { class: "l", text: l }));
  const nums = h("div", { class: "stat-row prof-nums" }, stat(p.total, T.statTotal), stat(p.week, T.statWeek), stat(p.streak, T.statStreak));
  if (!p.total) {
    return body.replaceChildren(nums, h("div", { class: "lib-empty" }, h("p", { text: T.profEmpty }), h("button", { type: "button", class: "lib-btn", onclick: () => go("modes") }, T.libPick)));
  }
  body.replaceChildren(
    nums,
    h(
      "div",
      { class: "prof-sheet" },
      scoresBlock(p),
      groupsBlock(p),
      activityBlock(p),
      swBlock(p),
      h("div", { class: "ptip", id: "prof-tip", "aria-hidden": "true", hidden: true }),
    ),
  );
  drawSparks();
}

function scoresBlock(p) {
  const head = h("h2", {}, T.profScores, p.scored ? h("span", { text: T.profScoresN(p.scored) }) : null);
  if (!p.scored) return h("section", { class: "pb" }, head, h("p", { class: "pb-empty", text: T.profScoresEmpty }));
  const rows = p.scores
    .filter((s) => s.points.length)
    .map((s) => {
      const diff = s.before != null ? s.now - s.before : null;
      const d = diff == null || Math.abs(diff) < 0.05 ? null : `${diff > 0 ? "↑" : "↓"} ${fmt1(Math.abs(diff))}`;
      const svg = svgEl("svg", { class: "spark", tabindex: 0, role: "img", "aria-label": T.sparkAria(T.score[s.k], s.points.length, fmt1(s.now)) });
      svg.dataset.k = s.k;
      bindSpark(svg);
      return h("div", { class: "spark-row" }, h("span", { class: "lab", text: T.score[s.k] }), svg, h("span", { class: "val" }, h("b", { text: fmt1(s.now) }), d ? h("small", { text: d }) : null));
    });
  return h("section", { class: "pb" }, head, rows, h("p", { class: "pb-note", text: T.profScoresNote }), scoresTable(p));
}

// Ekran oxuyucu üçün: hər xülasənin balları cədvəldə
function scoresTable(p) {
  const rows = new Map();
  for (const s of p.scores)
    for (const pt of s.points) {
      const r = rows.get(pt.t) ?? { t: pt.t, modeId: pt.modeId };
      r[s.k] = pt.v;
      rows.set(pt.t, r);
    }
  return h(
    "table",
    { class: "vh" },
    h("caption", { text: T.profTable }),
    h("thead", {}, h("tr", {}, [T.profDate, T.profMode, ...SCORE_KEYS.map((k) => T.score[k])].map((x) => h("th", { scope: "col", text: x })))),
    h("tbody", {}, [...rows.values()].map((r) => h("tr", {}, h("td", { text: fmtDate(r.t) }), h("td", { text: modeName(r.modeId) }), SCORE_KEYS.map((k) => h("td", { text: r[k] ?? "–" }))))),
  );
}

function sparkGeom(svg, n) {
  const W = svg.clientWidth || 160;
  const x = (i) => (n < 2 ? W / 2 : SPARK_PX + (i * (W - 2 * SPARK_PX)) / (n - 1));
  const y = (v) => SPARK_PY + ((5 - v) * (SPARK_H - 2 * SPARK_PY)) / 4;
  return { W, x, y };
}

const sparkSeries = (svg) => prof.data?.scores.find((x) => x.k === svg.dataset.k)?.points ?? [];

function drawSparks() {
  for (const svg of $("prof-body").querySelectorAll("svg.spark")) drawSpark(svg);
}

// Bal 1–5: altda nazik xətt (bal 1), 2px xətt, sonda (və ya seçilmiş nöqtədə) halqalı nöqtə
function drawSpark(svg) {
  const pts = sparkSeries(svg);
  if (!pts.length) return;
  const { W, x, y } = sparkGeom(svg, pts.length);
  svg.setAttribute("viewBox", `0 0 ${W} ${SPARK_H}`);
  const cur = svg._cur ?? null;
  const kids = [svgEl("line", { class: "base", x1: 0, x2: W, y1: y(1) + 0.5, y2: y(1) + 0.5 })];
  if (cur != null) kids.push(svgEl("line", { class: "cross", x1: x(cur), x2: x(cur), y1: 0, y2: SPARK_H }));
  if (pts.length > 1) kids.push(svgEl("path", { class: "ln", d: pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join("") }));
  const at = cur ?? pts.length - 1;
  kids.push(svgEl("circle", { class: "dot", cx: x(at), cy: y(pts[at].v), r: 4 }));
  svg.replaceChildren(...kids);
}

function bindSpark(svg) {
  const pick = (e) => {
    const n = sparkSeries(svg).length;
    if (!n) return;
    const { x } = sparkGeom(svg, n);
    const px = e.clientX - svg.getBoundingClientRect().left;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    showSpark(svg, best, false);
  };
  svg.addEventListener("pointerdown", pick);
  svg.addEventListener("pointermove", pick);
  svg.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && hideProfTip());
  svg.addEventListener("focus", () => svg._cur == null && showSpark(svg, sparkSeries(svg).length - 1, true));
  svg.addEventListener("blur", hideProfTip);
  svg.addEventListener("keydown", (e) => {
    const n = sparkSeries(svg).length;
    const cur = svg._cur ?? n - 1;
    const next = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: n - 1 }[e.key];
    if (next == null || !n) return;
    e.preventDefault();
    showSpark(svg, Math.max(0, Math.min(n - 1, next)), true);
  });
}

function showSpark(svg, i, announce) {
  const pts = sparkSeries(svg);
  const pt = pts[i];
  if (!pt) return;
  if (prof.active && prof.active !== svg) clearProfActive();
  prof.active = svg;
  svg._cur = i;
  drawSpark(svg);
  const { x, y } = sparkGeom(svg, pts.length);
  const r = svg.getBoundingClientRect();
  const sub = `${modeName(pt.modeId)}, ${fmtDate(pt.t)}`;
  placeProfTip(r.left + x(i), r.top + y(pt.v), String(pt.v), T.score[svg.dataset.k], sub, announce && `${T.score[svg.dataset.k]}: ${pt.v}. ${sub}`);
}

function clearProfActive() {
  const a = prof.active;
  prof.active = null;
  if (!a || a._cur == null) return;
  a._cur = null;
  if (a.matches("svg.spark")) drawSpark(a);
  else a.querySelector(".hc.cur")?.classList.remove("cur");
}

function hideProfTip() {
  clearProfActive();
  const tip = $("prof-tip");
  if (tip) tip.hidden = true;
}

// İpucu: dəyər qabaqda (böyük), ad və tarix arxada; nöqtənin üstündə, yer yoxdursa altında
function placeProfTip(cx, cy, value, label, sub, say) {
  const tip = $("prof-tip");
  if (!tip) return;
  tip.replaceChildren(h("b", { text: value }), label, h("small", { text: sub }));
  tip.hidden = false;
  const box = tip.offsetParent?.getBoundingClientRect() ?? { left: 0, top: 0, width: 360 };
  const w = tip.offsetWidth;
  const th = tip.offsetHeight;
  tip.style.left = `${Math.max(6, Math.min(box.width - w - 6, cx - box.left - w / 2))}px`;
  const top = cy - box.top - th - 12;
  tip.style.top = `${top < 4 ? cy - box.top + 14 : top}px`;
  if (say) $("prof-live").textContent = say;
}

function groupsBlock(p) {
  if (!p.groups.length) return null;
  const max = p.groups[0].n;
  return h(
    "section",
    { class: "pb" },
    h("h2", {}, T.profGroups),
    h(
      "div",
      { class: "gbars" },
      p.groups.map((g) =>
        h(
          "div",
          { class: "gbar" },
          h("span", { class: "gn", text: T.cat[g.id] ?? groups.find((x) => x.id === g.id)?.name.az ?? g.id }),
          h("span", { class: "gt", "aria-hidden": "true" }, h("i", { style: `width:${((g.n / max) * 100).toFixed(1)}%` })),
          h("b", { text: String(g.n) }),
        ),
      ),
    ),
  );
}

// Aktivlik: sütun = həftə (B.e. → B.), dairənin rəngi = o gün neçə söhbət (0, 1, 2, 3+)
function activityBlock(p) {
  const days = p.weeks.flat();
  const sum = T.profActiveSum(p.activeDays, p.rangeCount);
  const grid = h(
    "div",
    { class: "cal", tabindex: "0", role: "img", "aria-label": T.calAria(sum) },
    days.map((d, i) => h("span", { class: `hc l${heatLevel(d.n)}${d.future ? " fut" : ""}`, "data-i": i })),
  );
  bindCal(grid, days);
  const month = (w) => new Date(w[0].t).getMonth();
  return h(
    "section",
    { class: "pb" },
    h("h2", {}, T.profActivity, h("span", { text: T.profActivityN })),
    h(
      "div",
      { class: "cal-wrap" },
      h("span"),
      h("div", { class: "cal-m", "aria-hidden": "true" }, p.weeks.map((w, i) => h("span", { text: !i || month(w) !== month(p.weeks[i - 1]) ? MONTHS[month(w)] : "" }))),
      h("div", { class: "cal-d", "aria-hidden": "true" }, T.weekdayShort.map((d, i) => h("span", { text: i % 2 ? "" : d }))),
      grid,
    ),
    h("div", { class: "cal-leg" }, h("span", { text: sum }), h("span", { class: "scale", "aria-hidden": "true" }, T.heatLess, [1, 2, 3].map((l) => h("i", { class: `hc l${l}` })), T.heatMore)),
  );
}

function bindCal(grid, days) {
  const lastPast = days.findLastIndex((d) => !d.future);
  const show = (i, announce) => {
    const d = days[i];
    if (!d || d.future) return;
    if (prof.active && prof.active !== grid) clearProfActive();
    grid.querySelector(".hc.cur")?.classList.remove("cur");
    prof.active = grid;
    grid._cur = i;
    const cell = grid.children[i];
    cell.classList.add("cur");
    const r = cell.getBoundingClientRect();
    placeProfTip(r.left + r.width / 2, r.top, String(d.n), T.tipChat, profDay(d.t), announce && `${d.n} ${T.tipChat}. ${profDay(d.t)}`);
  };
  const pick = (e) => {
    const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".hc");
    if (c && grid.contains(c)) show(Number(c.dataset.i), false);
  };
  grid.addEventListener("pointerdown", pick);
  grid.addEventListener("pointermove", pick);
  grid.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && hideProfTip());
  grid.addEventListener("focus", () => grid._cur == null && show(lastPast, true));
  grid.addEventListener("blur", hideProfTip);
  grid.addEventListener("keydown", (e) => {
    const cur = grid._cur ?? lastPast;
    const next = { ArrowUp: cur - 1, ArrowDown: cur + 1, ArrowLeft: cur - 7, ArrowRight: cur + 7, Home: 0, End: lastPast }[e.key];
    if (next == null) return;
    e.preventDefault();
    if (next >= 0 && next <= lastPast) show(next, true);
  });
}

function swBlock(p) {
  if (!p.strongest && !p.tip) return null;
  const row = (k, x) => h("p", { class: "sw" }, h("span", { class: "k", text: k }), h("b", { text: T.score[x.k] }), h("span", { class: "v", text: fmt1(x.v) }));
  return h(
    "section",
    { class: "pb" },
    h("h2", {}, T.profSW),
    p.strongest ? row(T.profStrong, p.strongest) : null,
    p.weakest ? row(T.profWeak, p.weakest) : null,
    p.tip
      ? h("div", { class: "ptq" }, h("span", { class: "k", text: T.profTip }), h("p", { class: "q", text: p.tip.text }), h("span", { class: "src", text: `${modeName(p.tip.modeId)}, ${fmtDate(p.tip.t)}` }))
      : null,
  );
}

// Zəncir hesabatı: şaquli addım xətti (H4). steps: [{ label, modeId, rounds, text, summary?, baton?, wait? }]
// summary varsa "tam xülasə" açılır (hesabat ekranı); panel yalnız qısa mətni saxlayır.
function chainTimeline(steps, { pendingText = null } = {}) {
  return h(
    "ol",
    { class: "tl" },
    steps.map((st) =>
      h(
        "li",
        {},
        h("span", { class: "dot", "aria-hidden": "true" }),
        h("h3", { text: st.label }),
        h("span", { class: "md", text: T.reportRounds(modeName(st.modeId), Number(st.rounds)) }),
        st.wait
          ? pendingText
            ? h("div", { class: "rich ex-live" }, renderRich(parseWrapUp(pendingText).body))
            : h("p", { class: "thinking" }, h("span", { class: "spin", "aria-hidden": "true" }), T.sumWait)
          : h("p", { class: "ex", text: String(st.text ?? "").replace(/\*\*(.+?)\*\*/g, "$1") || T.reportNoSum }),
        !st.wait && st.summary
          ? h(
              "details",
              { class: "full" },
              h("summary", { text: T.reportFull }),
              st.baton ? h("p", { class: "edited", text: T.reportEdited }) : null,
              h("div", { class: "sum-content" }, renderSummaryContent(st.summary, st.modeId)),
            )
          : null,
      ),
    ),
  );
}

const plainChainSteps = (steps) => steps.map((st, i) => `${i + 1}. ${st.label} (${modeName(st.modeId)})\n${st.text || T.reportNoSum}`).join("\n\n");

// Xülasələr paneli
function entryBlock(it) {
  const mode = bundle.modes[it.modeId];
  const isChain = it.kind === "chain";
  const steps = isChain && Array.isArray(it.report) ? it.report.filter((x) => x && typeof x === "object").map((x) => ({ label: String(x.label ?? ""), modeId: x.modeId, rounds: Number(x.rounds), text: String(x.text ?? "") })) : null;
  const body = steps ? h("div", { class: "sum-content" }, chainTimeline(steps)) : h("div", { class: "sum-content" }, renderSummaryContent(String(it.summary ?? ""), it.modeId));
  const copyPlain = () => (steps ? `${chainById(it.chainId)?.name.az ?? T.chainTag}\n${String(it.topic ?? "")}\n\n${plainChainSteps(steps)}` : plainSummary(String(it.summary ?? ""), it.modeId));
  const metaName = isChain ? (chainById(it.chainId)?.name.az ?? T.chainTag) : (mode?.name.az ?? String(it.modeId ?? ""));
  const d = h("details", { class: "entry", "data-id": it.id, open: lib.open.has(it.id) });
  d.addEventListener("toggle", () => (d.open ? lib.open.add(it.id) : lib.open.delete(it.id)));
  const acts =
    lib.confirm === it.id
      ? [
          h("button", { type: "button", class: "danger", onclick: () => deleteEntry(it.id) }, T.libDelYes),
          h("button", { type: "button", onclick: () => ((lib.confirm = null), renderLibrary()) }, T.cancel),
        ]
      : [
          h("button", { type: "button", onclick: (e) => copyText(copyPlain(), e.currentTarget, body) }, T.copy),
          h("button", { type: "button", class: "danger", onclick: () => ((lib.confirm = it.id), renderLibrary()) }, T.libDel),
        ];
  d.append(
    h(
      "summary",
      {},
      h("span", { class: "t", text: String(it.topic ?? "") }),
      h("span", { class: "chev" }, icon("i-chev")),
      h("span", { class: "m", text: T.libMeta(metaName, Number(it.rounds), fmtDate(it.updatedAt)) }),
    ),
    h("div", { class: "body" }, body, h("div", { class: "acts" }, acts)),
  );
  return d;
}

const norm = (s) => String(s ?? "").toLocaleLowerCase("az");

function statusNote(id) {
  const note = $(id);
  const msg = { off: T.libOff, error: T.libError, slow: T.libSlow }[lib.status];
  note.hidden = !msg;
  if (msg) note.textContent = msg;
}

const loadingRow = () => h("p", { class: "thinking lib-wait" }, h("span", { class: "spin", "aria-hidden": "true" }), T.libLoading);

function renderLibrary() {
  const all = summaries();
  $("lib-sub").textContent = lib.status === "off" ? "" : T.libCount(all.length);
  statusNote("lib-note");
  $("lib-search").hidden = all.length < 2;
  const list = $("lib-list");
  if ((lib.status === "init" || lib.status === "loading") && !lib.items.length) return list.replaceChildren(loadingRow());
  if (!all.length) {
    return list.replaceChildren(
      lib.status === "off" ? "" : h("div", { class: "lib-empty" }, h("p", { text: T.libEmpty }), h("button", { type: "button", class: "lib-btn", onclick: () => go("modes") }, T.libPick)),
    );
  }
  const q = norm(state.libQ).trim();
  const items = q ? all.filter((it) => [it.topic, it.summary, bundle.modes[it.modeId]?.name.az, chainById(it.chainId)?.name.az].some((x) => norm(x).includes(q))) : all;
  if (!items.length) return list.replaceChildren(h("p", { class: "no-hit", text: T.noHit }));
  const catOf = (it) => (it.kind === "chain" ? CHAINS_TAB : (bundle.modes[it.modeId]?.category ?? it.category));
  const known = new Set([...groups.map((g) => g.id), CHAINS_TAB]);
  const sections = [
    ...groups.map((g) => ({ name: g.name.az, list: items.filter((it) => catOf(it) === g.id) })),
    { name: T.chainsTab, list: items.filter((it) => catOf(it) === CHAINS_TAB) },
    { name: T.otherCat, list: items.filter((it) => !known.has(catOf(it))) },
  ].filter(
    (x) => x.list.length,
  );
  list.replaceChildren(
    ...sections.map((sec) => h("section", { class: "lib-sec" }, h("h2", {}, sec.name, h("span", { text: T.libN(sec.list.length) })), h("div", { class: "lib-group" }, sec.list.map(entryBlock)))),
  );
}

function openLibraryAt(id) {
  if (id) lib.open.add(id);
  go("library");
  if (id) [...$("lib-list").querySelectorAll("details.entry")].find((d) => d.dataset.id === id)?.scrollIntoView({ block: "nearest" });
}

// Söhbətlər paneli (bitməmiş söhbətlər)
function convoRow(it) {
  const mode = bundle.modes[it.modeId];
  const isChain = it.kind === "chain";
  const meta = isChain
    ? T.convoChainMeta(chainById(it.chainId)?.name.az ?? "", Number(it.step) || 1, Number(it.steps) || 1, fmtDate(it.updatedAt))
    : T.libMeta(mode?.name.az ?? String(it.modeId ?? ""), Number(it.rounds), fmtDate(it.updatedAt));
  const topic = String(it.topic ?? "");
  const kids = [
    h(
      "button",
      { type: "button", class: "convo-main", disabled: !!lib.busy, onclick: () => resumeConvo(it.id) },
      isChain ? h("span", { class: "ctag", text: T.chainTag }) : null,
      h("span", { class: "t", text: topic }),
      h("span", { class: "m", text: lib.busy === it.id ? T.convoOpening : meta }),
    ),
    h("button", { type: "button", class: "convo-del", "aria-label": T.convoDel(topic), onclick: () => ((lib.confirm = it.id), renderConvos()) }, "×"),
  ];
  if (lib.confirm === it.id) {
    kids.push(
      h(
        "div",
        { class: "convo-ask" },
        h("span", { text: T.convoAsk }),
        h("button", { type: "button", class: "danger", onclick: () => deleteEntry(it.id) }, T.libDelYes),
        h("button", { type: "button", onclick: () => ((lib.confirm = null), renderConvos()) }, T.cancel),
      ),
    );
  }
  return h("div", { class: "convo" }, kids);
}

function renderConvos() {
  const all = convos();
  $("convo-sub").textContent = lib.status === "off" ? "" : T.convoCount(all.length);
  statusNote("convo-note");
  const list = $("convo-list");
  if ((lib.status === "init" || lib.status === "loading") && !lib.items.length) return list.replaceChildren(loadingRow());
  if (!all.length) {
    return list.replaceChildren(
      lib.status === "off" ? "" : h("div", { class: "lib-empty" }, h("p", { text: T.convoEmpty }), h("button", { type: "button", class: "lib-btn", onclick: () => go("modes") }, T.libPick)),
    );
  }
  list.replaceChildren(h("div", { class: "convo-group" }, all.map(convoRow)));
}

async function resumeConvo(id) {
  if (lib.busy || !lib.sess) return;
  const it = lib.items.find((i) => i.id === id);
  lib.busy = id;
  renderConvos();
  try {
    const snap = await withRetry(() => lib.sess.doc(id).get());
    if (!snap.exists) throw new Error("missing");
    if (it?.kind === "chain") {
      const run = restoreChainRun({ bundle, chains: chainsData, sample: sampleProxy, data: snap.data() });
      dropPending();
      Object.assign(state, {
        chain: run,
        session: run.session,
        chainDbId: id,
        chainCreatedAt: Number(it.createdAt) || Date.now(),
        sessionId: null,
        handoffDraft: null,
        stepOpen: new Set(),
        saveStatus: null,
        marks: new Map(),
        error: null,
        notice: null,
      });
      $("msg").value = "";
      lib.busy = null;
      return go(run.finished ? "report" : "session");
    }
    const s = restoreSession({ bundle, sample: sampleProxy, data: snap.data() });
    dropPending();
    Object.assign(state, {
      chain: null,
      chainDbId: null,
      session: s,
      sessionId: id,
      sessionCreatedAt: Number(it?.createdAt) || Date.now(),
      summaryRounds: it?.summaryRounds ?? null,
      saveStatus: null,
      marks: new Map(),
      error: null,
      notice: null,
    });
    $("msg").value = "";
    lib.busy = null;
    go("session");
  } catch {
    lib.busy = null;
    const note = $("convo-note");
    note.textContent = T.convoMissing;
    note.hidden = false;
    renderConvos();
  }
}

// ---------- Ekranlar ----------
function go(name, { focus = true } = {}) {
  state.screen = name;
  for (const id of SCREENS) $("s-" + id).hidden = id !== name;
  closeMenu();
  render();
  if (focus) $("s-" + name).querySelector("h1")?.focus({ preventScroll: true });
}

function render() {
  if (state.screen === "modes") renderModes();
  else if (state.screen === "topic") renderTopic();
  else if (state.screen === "session") renderSession();
  else if (state.screen === "summary") renderSummary();
  else if (state.screen === "library") renderLibrary();
  else if (state.screen === "convos") renderConvos();
  else if (state.screen === "profile") renderProfile();
  else if (state.screen === "handoff") renderHandoff();
  else if (state.screen === "report") renderReport();
}

function refreshNotes() {
  for (const id of ["modes-note", "topic-note"]) {
    const el = $(id);
    if (aiOff) el.textContent = T.aiOff;
    el.hidden = !aiOff;
  }
}

// Model çipi (üst panel): Model + Effort
function renderChip(btn) {
  const st = current();
  const m = MODELS.find((x) => x.id === st.model) ?? MODELS.find((x) => x.id === DEFAULT_MODEL);
  const parts = [m.label];
  if (st.effort) parts.push(T.effort[st.effort]);
  const kids = [];
  parts.forEach((p, i) => {
    if (i) kids.push(h("span", { class: "sep", "aria-hidden": "true" }));
    kids.push(p);
  });
  btn.replaceChildren(...kids, icon("i-chev"));
  btn.setAttribute("aria-label", T.chipLabel(parts.join(", ")));
}

// Ton və uzunluq çipi (söhbətdə aşağıda, K1): kilidli ton varsa o göstərilir; dil AZ deyilsə əlavə olunur
function renderStyleChip(btn) {
  const st = current();
  const tone = activeMode()?.fixed?.intensity ?? st.intensity;
  const parts = [T.intensity[tone], T.length[st.length]];
  if (st.language !== DEFAULTS.language) parts.push(String(st.language).toUpperCase());
  btn.replaceChildren(h("span", { class: "ring", "aria-hidden": "true" }), parts.join(" · "));
  btn.setAttribute("aria-label", T.styleLabel(parts.join(", ")));
}

// Rejim seçimi
// Zəncirin addım sırası: dairə + rejim adı + ox (kartda və mövzu ekranında)
function stepsLine(c) {
  return h(
    "span",
    { class: "steps-line" },
    c.steps.map((st, i) => [i ? h("span", { class: "to", "aria-hidden": "true", text: "→" }) : null, h("span", { class: "st" }, h("i", { "aria-hidden": "true" }), modeName(st.mode))]),
  );
}

function chainCard(c) {
  return h(
    "button",
    { type: "button", class: "mode chain", onclick: () => pickChain(c.id) },
    h("span", { class: "name", text: c.name.az }),
    stepsLine(c),
    h("span", { class: "use" }, h("span", { class: "k", text: T.when + ":" }), " ", c.when.az),
    h("span", { class: "use" }, h("span", { class: "k", text: T.gain + ":" }), " ", c.gain.az),
    h("span", { class: "go-row" }, h("span", { class: "cost", text: T.chainCost(c.steps.length, chainCostFloor(c)) }), h("span", { class: "go" }, T.start, icon("i-arrow", "arrow"))),
  );
}

function renderModes() {
  $("modes-sub").textContent = T.modesSub(bundle.order.length, groups.length, chainList.length);
  const tab = (id, label, cls) =>
    h(
      "button",
      {
        type: "button",
        id: "tab-" + id,
        class: cls,
        "aria-pressed": String(id === state.cat),
        onclick: () => {
          state.cat = id;
          store.set("cat", id);
          renderModes();
          $("tab-" + id).focus();
        },
      },
      label,
    );
  $("tabs").replaceChildren(...groups.map((g) => tab(g.id, T.cat[g.id] ?? g.name.az)), ...(chainList.length ? [tab(CHAINS_TAB, T.chainsTab, "chains")] : []));
  const s = state.session;
  const r = $("resume");
  const run = state.chain;
  const live = !!state.pending; // cavab hələ gəlir (istifadəçi axın zamanı geri qayıdıb): söhbətə qayıtmaq olsun
  r.hidden = run ? !((run.session || live) && !run.finished) : !(s && (s.messages.length > 1 || live));
  if (!r.hidden) $("resume-text").textContent = run ? T.resume(run.chain.name.az, run.topic) : T.resume(bundle.modes[s.modeId].name.az, s.topic);
  renderLibCount();
  refreshNotes();
  if (state.cat === CHAINS_TAB && chainList.length) {
    $("group-name").textContent = T.chainsGroup;
    $("group-count").textContent = T.chainCount(chainList.length);
    return $("mode-list").replaceChildren(...chainList.map(chainCard));
  }
  const g = groups.find((x) => x.id === state.cat) ?? groups[0];
  $("group-name").textContent = g.name.az;
  $("group-count").textContent = T.count(g.modes.length);
  $("mode-list").replaceChildren(...g.modes.map(modeCard));
}

// Rejim kartı (A1 + I2). Kartın içində iki düymə ola bilmədiyi üçün: əsas düymə (ad, izah) + alt sıra ("Nümunə", "Başla →").
// "Başla →" əsas düymənin təkrarıdır: toxunuş üçün görünür, klaviatura və ekran oxuyucu üçün gizlidir.
const openSamples = new Set(); // açıq nümunələr tab dəyişəndə də açıq qalır

function modeCard(m) {
  const dialog = Array.isArray(m.dialog) ? m.dialog : [];
  const open = dialog.length > 0 && openSamples.has(m.id);
  const sid = "sample-" + m.id;
  const toggle = (e) => {
    const now = !openSamples.has(m.id);
    if (now) openSamples.add(m.id);
    else openSamples.delete(m.id);
    e.currentTarget.setAttribute("aria-expanded", String(now));
    $(sid).hidden = !now;
  };
  return h(
    "div",
    { class: "mode" },
    h(
      "button",
      { type: "button", class: "mode-main", onclick: () => pickMode(m.id) },
      m.notice
        ? h("span", { class: "name-row" }, h("span", { class: "name", text: m.name.az }), h("span", { class: "badge", text: m.badge?.az ?? T.noticeBadge }))
        : h("span", { class: "name", text: m.name.az }),
      h("span", { class: "use" }, h("span", { class: "k", text: T.when + ":" }), " ", m.when.az),
      h("span", { class: "use" }, h("span", { class: "k", text: T.gain + ":" }), " ", m.gain.az),
    ),
    dialog.length
      ? h(
          "div",
          { class: "sample", id: sid, role: "group", "aria-label": T.sampleLabel(m.name.az), hidden: !open },
          dialog.map((s) =>
            h("p", { class: s.role === "ai" ? "s-ai" : "s-u" }, h("span", { class: "who", text: s.role === "ai" ? T.sampleAi : T.sampleYou }), h("span", { class: "tx", text: s.text.az })),
          ),
        )
      : null,
    h(
      "div",
      { class: "go-row" },
      dialog.length
        ? h("button", { type: "button", class: "peek", "aria-expanded": String(open), "aria-controls": sid, onclick: toggle }, T.sample, h("span", { class: "chev", "aria-hidden": "true" }))
        : h("span"),
      h("button", { type: "button", class: "go", tabindex: "-1", "aria-hidden": "true", onclick: () => pickMode(m.id) }, T.start, icon("i-arrow", "arrow")),
    ),
  );
}

// Hər yeni söhbət Sonnet ilə başlayır (K1): mövzu ekranında seçilən model yalnız o söhbətə keçir
const freshModel = () => {
  state.settings = { ...state.settings, model: DEFAULT_MODEL };
};

function pickMode(id) {
  freshModel();
  state.modeId = id;
  state.chainPick = null;
  state.topicDraft = state.switchTopic ?? "";
  go("topic");
}

function pickChain(id) {
  freshModel();
  state.chainPick = id;
  state.topicDraft = "";
  go("topic");
}

// Mövzu (rejim və ya zəncir üçün eyni ekran)
const topicSubject = () => (state.chainPick ? chainById(state.chainPick) : bundle.modes[state.modeId]) ?? null;

function renderTopic() {
  const m = topicSubject();
  if (!m) return go("modes");
  const isChain = !!state.chainPick;
  $("topic-cat").textContent = isChain ? T.chainsTab : (T.cat[m.category] ?? "");
  $("topic-mode").textContent = m.name.az;
  $("topic-tagline").textContent = m.tagline.az;
  const tc = $("topic-chain");
  tc.hidden = !isChain;
  tc.replaceChildren(...(isChain ? [stepsLine(m), h("span", { class: "cost", text: T.chainCost(m.steps.length, chainCostFloor(m)) })] : []));
  const tn = $("topic-notice");
  tn.hidden = !m.notice;
  $("topic-notice-text").textContent = m.notice?.az ?? "";
  $("topic-label").textContent = m.inputLabel.az;
  const ta = $("topic-input");
  ta.placeholder = m.inputPlaceholder.az;
  ta.maxLength = LIMITS.maxTopicChars;
  ta.value = state.topicDraft;
  $("topic-example").textContent = m.example.az;
  renderChip($("topic-chip"));
  syncSettings();
  refreshNotes();
}

function startChain(topic) {
  let run;
  try {
    run = createChainRun({ bundle, chain: getChain(chainsData, state.chainPick), topic, settings: state.settings, sample: sampleProxy });
  } catch (err) {
    const note = $("topic-note");
    note.textContent = err.message;
    note.hidden = false;
    return;
  }
  dropPending();
  Object.assign(state, {
    chain: run,
    session: null,
    sessionId: null,
    chainDbId: newId(),
    chainCreatedAt: Date.now(),
    handoffDraft: null,
    stepOpen: new Set(),
    summaryRounds: null,
    saveStatus: null,
    switchTopic: null,
    topicDraft: "",
    marks: new Map(),
    error: null,
    notice: null,
  });
  $("msg").value = "";
  autosize();
  go("session", { focus: false });
  runCall("start");
}

function startSession(e) {
  e.preventDefault();
  const ta = $("topic-input");
  const topic = ta.value.trim();
  if (!topic) return ta.focus();
  if (state.chainPick) return startChain(topic);
  let s;
  try {
    s = createSession({ bundle, modeId: state.modeId, topic, settings: state.settings, sample: sampleProxy });
  } catch (err) {
    const note = $("topic-note");
    note.textContent = err.message;
    note.hidden = false;
    return;
  }
  dropPending();
  Object.assign(state, { chain: null, chainDbId: null, session: s, sessionId: newId(), sessionCreatedAt: Date.now(), summaryRounds: null, saveStatus: null, switchTopic: null, topicDraft: "", marks: new Map(), error: null, notice: null });
  $("msg").value = "";
  autosize();
  go("session", { focus: false });
  runCall("start");
}

// Zəncir: üst paneldə addım çipi (H2) və alt pəncərədə bütün addımlar
function renderStepChip() {
  const run = state.chain;
  const chip = $("ses-steps");
  chip.hidden = !run;
  $("ses-mode").hidden = !!run;
  if (!run) return;
  const i = Math.max(0, run.stepIndex);
  const st = run.chain.steps[i];
  const n = run.chain.steps.length;
  chip.replaceChildren(h("b", { text: `${i + 1}/${n}` }), h("span", { text: modeName(st.mode) }), icon("i-chev"));
  chip.setAttribute("aria-label", T.stepChipAria(i + 1, n, st.label.az, modeName(st.mode)));
}

function renderChainSteps() {
  const run = state.chain;
  if (!run) return;
  const done = new Map(run.completed.map((c) => [c.index, c]));
  const cur = Math.max(0, run.stepIndex);
  $("cs-title").textContent = run.chain.name.az;
  $("cs-cost").textContent = T.chainCost(run.chain.steps.length, chainCostFloor(run.chain));
  $("cs-list").replaceChildren(
    ...run.chain.steps.map((st, i) => {
      const c = done.get(i);
      const cls = c ? "done" : i === cur ? "now" : null;
      const open = c && state.stepOpen.has(i);
      return h(
        "li",
        { class: cls, "aria-current": i === cur ? "step" : null },
        h("span", { class: "dot", "aria-hidden": "true" }),
        h("span", { class: "nm", text: st.label.az }),
        h("span", { class: "hint", text: [modeName(st.mode), c ? T.stepState.done : i === cur ? T.stepState.now : st.hint.az].join(" · ") }),
        c
          ? h(
              "button",
              {
                type: "button",
                class: "sum-toggle",
                "aria-expanded": String(!!open),
                onclick: () => {
                  if (open) state.stepOpen.delete(i);
                  else state.stepOpen.add(i);
                  renderChainSteps();
                },
              },
              open ? T.hideSum : T.showSum,
            )
          : null,
        open ? h("div", { class: "rich step-sum" }, renderRich(c.text || T.reportNoSum)) : null,
      );
    }),
  );
}

function openChainSteps() {
  if (!state.chain) return;
  renderChainSteps();
  $("scrim").hidden = false;
  $("chainsteps").hidden = false;
  $("cs-done").focus();
}

function closeChainSteps() {
  if ($("chainsteps").hidden) return;
  $("scrim").hidden = true;
  $("chainsteps").hidden = true;
  if (!$("ses-steps").hidden) $("ses-steps").focus();
}

// Sessiya
function renderSession() {
  const s = state.session;
  if (!s && !state.chain) return go("modes");
  const mode = viewMode();
  $("ses-mode").textContent = mode.name.az;
  $("ses-topic").textContent = state.chain ? state.chain.topic : s.topic; // zəncirdə addımın mövzusu daxili mətndir, ilkin mövzu göstərilir
  renderStepChip();
  // Xəbərdarlıq qeydi (modes/<id>.md: notice.az; söhbətdə qısa forması noticeShort.az)
  const sn = $("ses-notice");
  sn.hidden = !mode.notice;
  $("ses-notice-text").textContent = mode.noticeShort?.az ?? mode.notice?.az ?? "";
  sn.title = mode.notice?.az ?? "";
  renderChip($("ses-chip"));
  renderStyleChip($("style-chip"));
  renderThread(true);
  renderDock();
}

// Mərhələ göstəricisi (yalnız modes/<id>.md-də ## stages olan rejimlər). Mərhələni model <stage n="K"/> ilə bildirir.
function stageNow() {
  const s = state.session;
  const list = s && bundle.modes[s.modeId]?.stages;
  if (!list?.length) return null;
  const p = state.pending;
  const live = p && p.kind !== "wrap" ? splitStage(p.text ?? "").stage : null; // axında gələn işarə dərhal görünür
  let msgs = s.messages.slice(1);
  if (p?.kind === "regen" && msgs.at(-1)?.role === "assistant") msgs = msgs.slice(0, -1); // yenidən yaranan cavab sayılmır
  const n = live != null ? Math.min(Math.max(live, 1), list.length) : (currentStage(msgs, list.length) ?? 1);
  return { list, n };
}

const stepClass = (i, n) => (i + 1 < n ? "done" : i + 1 === n ? "now" : null);

function renderStage() {
  const b = $("ses-stage");
  const cur = stageNow();
  b.hidden = !cur;
  if (!cur) return;
  const { list, n } = cur;
  const st = list[n - 1];
  $("stage-segs").replaceChildren(...list.map((_, i) => h("i", { class: stepClass(i, n) })));
  $("stage-text").replaceChildren(h("b", { class: "num", text: `${n}/${list.length}` }), h("span", { class: "nm", text: `${st.name.az}:` }), " ", st.hint.az);
  b.setAttribute("aria-label", T.stageAria(n, list.length, st.name.az, st.hint.az));
  if (!$("stages").hidden) renderStageList();
}

function renderStageList() {
  const cur = stageNow();
  if (!cur) return;
  $("stage-list").replaceChildren(
    ...cur.list.map((st, i) =>
      h(
        "li",
        { class: stepClass(i, cur.n), "aria-current": i + 1 === cur.n ? "step" : null },
        h("span", { class: "dot", "aria-hidden": "true" }),
        h("span", { class: "nm", text: st.name.az }),
        h("span", { class: "hint", text: st.hint.az }),
      ),
    ),
  );
}

function openStages() {
  if (!stageNow()) return;
  renderStageList();
  $("scrim").hidden = false;
  $("stages").hidden = false;
  $("stages-done").focus();
}

function closeStages() {
  if ($("stages").hidden) return;
  $("scrim").hidden = true;
  $("stages").hidden = true;
  if (!$("ses-stage").hidden) $("ses-stage").focus();
}

const head =(num, tag) => h("header", {}, h("span", { class: "num", text: num }), h("span", { class: "tag", text: tag }));
const meBlock = (text) => h("div", { class: "me" }, h("p", { text }), h("small", { text: T.you }));
const thinking = () => h("div", { class: "thinking" }, h("span", { class: "spin", "aria-hidden": "true" }), T.thinking);

function voiceBlock(v) {
  if (v.name === "Moderator") return h("div", { class: "mod" }, h("b", { text: T.moderator }), h("div", { class: "rich" }, renderRich(v.text)));
  if (!v.name) return h("article", { class: "ai" }, h("div", { class: "rich" }, renderRich(v.text)));
  if (!state.marks.has(v.name)) state.marks.set(v.name, state.marks.size % 4);
  return h(
    "article",
    { class: "voice" },
    h("span", { class: "mark m" + state.marks.get(v.name), "aria-hidden": "true" }),
    h("b", { text: v.name }),
    h("div", { class: "rich" }, renderRich(v.text)),
  );
}

function aiBlock(mode, round, text, streaming) {
  const num = String(round).padStart(2, "0");
  const busy = streaming ? "true" : null;
  if (!mode.multiVoice) text = splitStage(text, { streaming }).text; // mərhələ işarəsi ekranda görünmür
  if (!text) return h("article", { class: "ai", "aria-busy": "true" }, head(num, mode.name.az), thinking());
  if (!mode.multiVoice) return h("article", { class: "ai", "aria-busy": busy }, head(num, mode.name.az), h("div", { class: "rich" }, renderRich(text)));
  return h(
    "div",
    { class: "round-group", "aria-busy": busy },
    h("div", { class: "round" }, h("span", { class: "num", text: num }), h("span", { class: "tag", text: mode.name.az })),
    parseVoices(text).map(voiceBlock),
  );
}

function errorBlock(err) {
  return h(
    "div",
    { class: "err", role: "alert" },
    h("p", { text: T.err[err.kind] ?? T.err.other }),
    err.kind === "other" && err.message ? h("p", { class: "detail", text: err.message }) : null,
    err.kind !== "unavailable" ? h("button", { type: "button", class: "btn-line", onclick: () => err.retry() }, T.retry) : null,
  );
}

function nearBottom(el) {
  return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
}

function renderThread(forceBottom = false) {
  const s = state.session;
  if (!s && !state.chain) return;
  const mode = viewMode();
  const msgs = s ? s.messages.slice(1) : []; // birinci mesaj təlimat + mövzudur; zəncir başlamamışdırsa mesaj yoxdur
  const p = state.pending;
  if (p?.kind === "regen" && msgs.at(-1)?.role === "assistant") msgs.pop();
  const kids = [];
  let round = 0;
  for (const m of msgs) kids.push(m.role === "assistant" ? aiBlock(mode, ++round, m.content, false) : meBlock(m.content));
  if (p && p.kind !== "wrap") {
    if (p.userText) kids.push(meBlock(p.userText));
    p.round = round + 1;
    const blk = aiBlock(mode, p.round, p.text, true);
    blk.id = "streaming";
    kids.push(blk);
  }
  if (state.notice) kids.push(h("p", { class: "notice", text: state.notice }));
  if (state.error) kids.push(errorBlock(state.error));
  const th = $("thread");
  const stick = forceBottom || nearBottom(th);
  th.replaceChildren(...kids);
  if (stick) th.scrollTop = th.scrollHeight;
  renderStage();
}

function updateStreaming() {
  const p = state.pending;
  const old = $("streaming");
  if (!p || !old || state.screen !== "session") return;
  const th = $("thread");
  const stick = nearBottom(th);
  const blk = aiBlock(viewMode(), p.round, p.text, true);
  blk.id = "streaming";
  old.replaceWith(blk);
  if (stick) th.scrollTop = th.scrollHeight;
  renderStage();
}

function canSend() {
  const s = state.session;
  return !!s && !state.pending && s.messages.length >= 2 && s.messages.at(-1).role === "assistant";
}

function renderDock() {
  const s = state.session;
  const busy = !!state.pending;
  const ok = canSend();
  const chips = s?.truncated ? [T.cont, ...T.chips] : T.chips;
  $("chips").replaceChildren(...chips.map((c) => h("button", { type: "button", class: "chip", disabled: !ok, onclick: () => send(c) }, c)));
  const btn = $("send");
  btn.classList.toggle("stop", busy);
  btn.setAttribute("aria-label", busy ? T.stop : T.send);
  btn.replaceChildren(busy ? h("i", { class: "sq" }) : icon("i-send"));
  const run = state.chain;
  const w = $("wrap");
  w.textContent = !run ? T.wrap : run.isLast ? T.chainFinish : T.chainNext(modeName(run.chain.steps[run.stepIndex + 1]?.mode));
  w.disabled = !ok;
}

// "Bitir və xülasə" düyməsi; zəncirdə: növbəti addım (keçid ekranı) və ya zənciri bitir (hesabat)
function onWrap() {
  const run = state.chain;
  if (!run) return runCall("wrap");
  if (run.isLast) return runCall("finish");
  if (run.summaryFresh) return go("handoff"); // xülasə artıq hazırdır (istifadəçi keçid ekranından qayıdıb)
  runCall("prep");
}

function autosize() {
  const el = $("msg");
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 140) + "px";
}

function send(text) {
  const t = String(text ?? "").trim();
  if (!t || !canSend()) return;
  if (t.length > LIMITS.maxMessageChars) {
    state.notice = T.tooLong(LIMITS.maxMessageChars);
    return renderThread();
  }
  $("msg").value = "";
  autosize();
  runCall("send", t);
}

function noticeFor(r) {
  const parts = [];
  if (r?.trimmed) parts.push(T.trimmed);
  const want = current().model;
  const got = r?.modelApplied;
  if (want && (got === false || (typeof got === "string" && got && !got.startsWith(want)))) {
    parts.push(T.modelFallback(typeof got === "string" ? labelOf(got) : null));
  }
  return parts.join(" ") || null;
}

// Söhbət əvəz olunanda (yeni söhbət, zəncir, Söhbətlərdən davam) arxada gedən sorğu dayandırılır.
// state.pending dərhal boşalır: runCall həmin sorğunun nəticəsini yeni söhbətə yazmır (bax: mine).
function dropPending() {
  const p = state.pending;
  if (!p) return;
  state.pending = null;
  p.ctrl.abort();
}

// Bütün Claude çağırışları buradan keçir: start | send | regen | wrap
// Zəncirdə əlavə olaraq: prep (xülasə → keçid ekranı) | next (arg = baton) | finish (hesabat)
async function runCall(kind, arg) {
  const s = state.session;
  const run = state.chain;
  if ((!s && !run) || state.pending) return;
  const target = persistTarget();
  const ctrl = new AbortController();
  const p = { kind, userText: kind === "send" ? arg : null, text: "", ctrl, round: 0 };
  Object.assign(state, { pending: p, error: null, notice: null });
  if (kind === "wrap") go("summary", { focus: false });
  else if (kind === "prep") go("handoff", { focus: false });
  else if (kind === "finish") go("report", { focus: false });
  else if (kind === "next") renderHandoff();
  else if (state.screen === "session") {
    renderThread(true);
    renderDock();
  }
  syncSettings();
  const opts = {
    signal: ctrl.signal,
    onText: ({ text }) => {
      if (state.pending !== p) return;
      p.text = String(text ?? "");
      if (kind === "wrap") renderSummaryBody();
      else if (kind === "prep" || kind === "next") renderHandoffLive();
      else if (kind === "finish") renderReport();
      else updateStreaming();
    },
  };
  try {
    let r;
    if (run) {
      if (kind === "start") r = await run.start(opts);
      else if (kind === "send") r = await run.send(arg, opts);
      else if (kind === "regen") r = await run.regenerate(opts);
      else if (kind === "prep") r = await run.summarize(opts);
      else if (kind === "next") r = await run.next(opts, { baton: arg });
      else r = await run.finish(opts);
    } else if (kind === "start") r = await s.start(opts);
    else if (kind === "send") r = await s.send(arg, opts);
    else if (kind === "regen") r = await s.regenerate(opts);
    else r = await s.wrapUp(opts);
    // mine=false: istifadəçi bu arada başqa söhbətə keçib (dropPending). Cavab yalnız öz qeydinə yazılır.
    const mine = state.pending === p;
    if (mine) state.pending = null;
    if (kind === "wrap") target.summaryRounds = s.messages.filter((m) => m.role === "assistant").length;
    persistSession(mine && (kind === "wrap" || kind === "finish"), target);
    if (!mine) return;
    state.notice = noticeFor(r);
    if (run) state.session = run.session;
    if (kind === "wrap") state.summaryRounds = target.summaryRounds;
    if (kind === "prep") state.handoffDraft = plainBody(r?.summary);
    if (kind === "next") {
      Object.assign(state, { handoffDraft: null, marks: new Map() });
      go("session", { focus: false });
    }
  } catch (err) {
    if (state.pending !== p) return; // dayandırılmış köhnə sorğu: vəziyyət dəyişməyib, yeni söhbətə toxunma
    state.pending = null;
    const k = err?.code === "unavailable" ? "unavailable" : classifyError(err);
    if (p.userText && !$("msg").value) $("msg").value = p.userText; // göndərilməyən mətn itmir
    const retry =
      kind === "send" ? () => send($("msg").value || arg) : kind === "next" ? () => runCall("next", state.handoffDraft ?? arg) : () => runCall(kind, arg);
    if (k === "aborted") {
      if (kind === "start") state.error = { kind: "stopped", retry };
      else state.notice = T.stopped;
    } else if (k !== "busy") {
      state.error = { kind: k, message: err?.message ?? "", retry };
    }
    if (kind === "wrap" && state.screen === "summary") go("session", { focus: false });
    if ((kind === "prep" && state.screen === "handoff") || (kind === "finish" && state.screen === "report")) go("session", { focus: false });
  }
  if (run ? state.chain === run : state.session === s) {
    if (state.screen === "session") {
      renderThread();
      renderDock();
    } else if (state.screen === "summary") renderSummary();
    else if (state.screen === "handoff") renderHandoff();
    else if (state.screen === "report") renderReport();
  }
  autosize();
  syncSettings();
}

// Menyu
function openMenu() {
  const s = state.session;
  const busy = !!state.pending;
  $("m-regen").disabled = busy || !s || s.messages.length < 2 || s.messages.at(-1).role !== "assistant";
  $("m-undo").disabled = busy || !s || s.messages.length <= 2;
  $("m-switch").disabled = busy;
  $("m-new").disabled = busy;
  // Zəncirdə "Rejimi dəyiş" yoxdur; əvəzində "Zənciri burada bitir" (hesabata keçir, H5)
  $("m-switch").hidden = !!state.chain;
  $("m-endchain").hidden = !state.chain;
  $("m-endchain").disabled = busy || !s || s.messages.length < 2 || s.messages.at(-1).role !== "assistant";
  const menu = $("menu");
  const screen = $("s-session").getBoundingClientRect();
  menu.style.bottom = screen.bottom - $("menu-btn").getBoundingClientRect().top + 6 + "px";
  menu.hidden = false;
  $("menu-btn").setAttribute("aria-expanded", "true");
  menu.querySelector("button:not(:disabled)")?.focus();
}

function closeMenu() {
  if ($("menu").hidden) return;
  $("menu").hidden = true;
  $("menu-btn").setAttribute("aria-expanded", "false");
}

// Xülasə
function renderSummary() {
  const s = state.session;
  if (!s) return go("modes");
  const rounds = s.messages.filter((m) => m.role === "assistant").length;
  $("sum-num").textContent = String(rounds).padStart(2, "0");
  $("sum-meta").textContent = T.rounds(rounds, bundle.modes[s.modeId].name.az);
  $("sum-topic").textContent = s.topic;
  renderSummaryBody();
}

function renderSummaryBody() {
  const s = state.session;
  if (!s) return;
  const p = state.pending?.kind === "wrap" ? state.pending : null;
  const text = p ? p.text : (s.summary ?? "");
  $("sum-body").replaceChildren(text ? renderSummaryContent(text, s.modeId) : h("p", { class: "thinking" }, h("span", { class: "spin", "aria-hidden": "true" }), T.sumWait));
  $("sum-copy").hidden = !!p || !s.summary;
  $("sum-new").hidden = !!p;
  $("sum-back").textContent = p ? T.stop : T.backToSession;
  const st = p ? null : state.saveStatus;
  const link = (label, fn) => h("button", { type: "button", onclick: fn }, label);
  const parts = {
    saving: [T.saving],
    saved: [T.saved, link(T.viewInLib, () => openLibraryAt(state.sessionId))],
    failed: [T.saveFail, link(T.retry, () => persistSession(true))],
    full: [T.saveFull, link(T.viewInLib, () => openLibraryAt(null))],
    off: [T.saveOff],
  }[st] ?? [];
  const sn = $("sum-save");
  sn.replaceChildren(...parts.map((x) => (typeof x === "string" ? h("span", { text: x }) : x)));
  sn.hidden = !parts.length;
}

function copySummary() {
  const text = state.session?.summary;
  if (text) copyText(plainSummary(text, state.session.modeId), $("sum-copy"), $("sum-body"));
}

function leaveSummary() {
  if (state.pending?.kind === "wrap") state.pending.ctrl.abort();
  else go("session");
}

function newSession() {
  dropPending();
  Object.assign(state, {
    session: null,
    sessionId: null,
    sessionCreatedAt: 0,
    summaryRounds: null,
    saveStatus: null,
    switchTopic: null,
    error: null,
    notice: null,
    chain: null,
    chainDbId: null,
    chainCreatedAt: 0,
    handoffDraft: null,
    stepOpen: new Set(),
  });
  go("modes");
}

// ---------- Zəncir: keçid ekranı (H3) ----------
// Xülasə yazılır (prep) → istifadəçi mətni redaktə edir → "Davam et" (next, arg = mətn) → növbəti addım
function hoNames() {
  const run = state.chain;
  const i = run.stepIndex;
  return { i, from: modeName(run.chain.steps[i].mode), to: modeName(run.chain.steps[i + 1]?.mode), toMode: bundle.modes[run.chain.steps[i + 1]?.mode] };
}

function renderHandoff() {
  const run = state.chain;
  const p = state.pending;
  const busy = !!p && (p.kind === "prep" || p.kind === "next");
  if (!run || run.finished || run.isLast || !run.session || (!busy && !run.summaryFresh)) return go(run && run.session && !run.finished ? "session" : "modes");
  const { i, from, to } = hoNames();
  $("ho-chain").textContent = run.chain.name.az;
  $("ho-kicker").textContent = T.hoKicker(i + 1, from, to);
  $("ho-edit").hidden = busy;
  if (!busy) {
    const ta = $("ho-text");
    if (state.handoffDraft == null) state.handoffDraft = plainBody(run.session.summary);
    if (ta.value !== state.handoffDraft) ta.value = state.handoffDraft;
    $("ho-note").textContent = T.hoNote(to);
    updateHandoffCount();
  }
  const btn = $("ho-go");
  btn.classList.toggle("stop", busy);
  btn.replaceChildren(...(busy ? [h("span", { text: T.stop }), h("i", { class: "sq", "aria-hidden": "true" })] : [h("span", { text: T.hoGo(to) }), icon("i-arrow", "arrow")]));
  renderHandoffLive();
}

function updateHandoffCount() {
  const v = $("ho-text").value;
  $("ho-count").textContent = T.hoChars(v.length);
  const empty = !v.trim();
  $("ho-empty").hidden = !empty;
  if (!state.pending) $("ho-go").disabled = empty;
}

function renderHandoffLive() {
  const run = state.chain;
  if (!run || state.screen !== "handoff") return;
  const p = state.pending;
  const { from, to, toMode } = hoNames();
  const kids = [];
  if (p?.kind === "prep") {
    const body = parseWrapUp(p.text).body;
    kids.push(h("div", { class: "ho-card", "aria-busy": "true" }, h("span", { class: "lab", text: T.hoWriting }), body ? h("div", { class: "rich" }, renderRich(body)) : thinking()));
  } else if (p?.kind === "next") {
    kids.push(
      h(
        "div",
        { class: "prog", role: "status" },
        h("div", { class: "ps ok" }, h("i", { "aria-hidden": "true" }), h("span", { text: T.hoReady(from) })),
        h("div", { class: "ps run" }, h("i", { "aria-hidden": "true" }), h("span", {}, T.hoStarting(to), h("small", { text: T.hoFirst }))),
      ),
    );
    const t = toMode?.multiVoice ? parseVoices(p.text).map((v) => v.text).join("\n\n") : splitStage(p.text, { streaming: true }).text;
    if (t.trim()) kids.push(h("div", { class: "ai ho-preview" }, h("div", { class: "rich" }, renderRich(t))));
  }
  if (state.notice) kids.push(h("p", { class: "notice", text: state.notice }));
  if (state.error) kids.push(errorBlock(state.error));
  const live = $("ho-live");
  live.replaceChildren(...kids);
  live.hidden = !kids.length;
}

function onHandoffGo() {
  if (state.pending) return state.pending.ctrl.abort();
  const text = $("ho-text").value.trim();
  if (!text) return $("ho-text").focus();
  state.handoffDraft = $("ho-text").value;
  runCall("next", text);
}

function leaveHandoff() {
  if (state.pending) return state.pending.ctrl.abort(); // prep dayandırılsa söhbətə qayıdır, next dayandırılsa burada qalır
  Object.assign(state, { error: null, notice: null });
  go("session");
}

// ---------- Zəncir: hesabat (H4) ----------
function reportSteps() {
  const run = state.chain;
  const p = state.pending?.kind === "finish";
  const steps = run.report().steps;
  return steps.map((st, idx) => ({ ...st, text: stepText(st), wait: p && idx === steps.length - 1 }));
}

function renderReport() {
  const run = state.chain;
  const p = state.pending?.kind === "finish" ? state.pending : null;
  if (!run || !run.session || (!p && !run.finished)) return go(run && run.session ? "session" : "modes");
  const steps = reportSteps();
  $("rep-num").textContent = String(steps.length).padStart(2, "0");
  $("rep-title").textContent = T.reportTitle(run.chain.name.az);
  $("rep-meta").textContent = T.reportMeta(steps.length, run.chain.steps.length);
  $("rep-topic").textContent = run.topic;
  $("rep-list").replaceChildren(chainTimeline(steps, { pendingText: p?.text || null }));
  $("rep-copy").hidden = !!p;
  $("rep-new").hidden = !!p;
  $("rep-back").setAttribute("aria-label", p ? T.stop : T.libPick);
  renderReportSave();
}

function renderReportSave() {
  const st = state.pending ? null : state.saveStatus;
  const link = (label, fn) => h("button", { type: "button", onclick: fn }, label);
  const parts = {
    saving: [T.saving],
    saved: [T.saved, link(T.viewInLib, () => openLibraryAt(state.chainDbId))],
    failed: [T.saveFail, link(T.retry, () => persistSession(true))],
    full: [T.saveFull, link(T.viewInLib, () => openLibraryAt(null))],
    off: [T.saveOff],
  }[st] ?? [];
  const sn = $("rep-save");
  sn.replaceChildren(...parts.map((x) => (typeof x === "string" ? h("span", { text: x }) : x)));
  sn.hidden = !parts.length;
}

function copyReport() {
  const run = state.chain;
  if (!run) return;
  copyText(`${run.chain.name.az}\n${run.topic}\n\n${plainChainSteps(reportSteps())}`, $("rep-copy"), $("rep-list"));
}

function leaveReport() {
  if (state.pending?.kind === "finish") return state.pending.ctrl.abort();
  go("modes");
}

function newChain() {
  state.cat = CHAINS_TAB;
  store.set("cat", CHAINS_TAB);
  newSession();
}

// Ayarlar (K1): iki qrup. "model" üst paneldəki çipdən açılır; "style" söhbətdə aşağıdakı çipdən
// və mövzu ekranında açıq sıralar kimi görünür. Hər görünüşün öz prefiksi var (radio id-ləri təkrarlanmasın).
const SETS = {
  model: { opts: MODELS.map((m) => [m.id, m.label]), hint: () => T.hintModel(MODELS.find((m) => m.id === DEFAULT_MODEL)?.label ?? DEFAULT_MODEL) },
  effort: { opts: [[null, T.auto], ...EFFORTS.map((e) => [e, T.effortName[e]])] },
  intensity: { opts: Object.entries(T.intensity) },
  length: { opts: Object.entries(T.length) },
  language: { opts: Object.keys(bundle.common.languages).map((k) => [k, k.toUpperCase()]) },
};
const SET_GROUPS = { model: ["model", "effort"], style: ["intensity", "length", "language"] };
const setId = (prefix, key, v) => `${prefix}-${key}-${v ?? "auto"}`;
// Görünüşlər: pəncərə (açılan qrup) və mövzu ekranındakı açıq sıralar (həmişə style)
const setViews = () => [
  { prefix: "set", keys: SET_GROUPS[state.setGroup] ?? [] },
  { prefix: "tp", keys: SET_GROUPS.style },
];

function settingRows(prefix, keys) {
  return keys.map((key) => {
    const def = SETS[key];
    return h(
      "fieldset",
      { class: "row" },
      h("legend", { text: T.sets[key] }),
      h(
        "div",
        { class: "seg" },
        def.opts.map(([v, label]) => [
          h("input", { type: "radio", name: `${prefix}-${key}`, id: setId(prefix, key, v), value: v ?? "", onchange: () => applySetting(key, v) }),
          h("label", { for: setId(prefix, key, v), text: label }),
        ]),
      ),
      def.hint ? h("p", { class: "hint", text: def.hint() }) : null,
      h("p", { class: "hint fixed", id: `${prefix}-fixed-${key}`, hidden: true }),
    );
  });
}

function buildSettings(group) {
  state.setGroup = group;
  $("set-title").textContent = T.setTitle[group];
  $("set-rows").replaceChildren(...settingRows("set", SET_GROUPS[group]));
}

// Ayarlar hansı rejim üçündür: söhbətdə sessiyanın, mövzu ekranında seçilən rejimin
const activeMode = () => bundle.modes[inSession() ? state.session.modeId : state.screen === "topic" && !state.chainPick ? state.modeId : null] ?? null;

function syncSettings() {
  const st = current();
  const busy = !!state.pending && !!inSession();
  const fixed = activeMode()?.fixed ?? {};
  for (const { prefix, keys } of setViews()) {
    for (const key of keys) {
      const lock = fixed[key] ?? null; // rejim bu ayarı kilidləyib (məs. fixed.intensity: hard)
      const note = $(`${prefix}-fixed-${key}`);
      if (!note) continue;
      for (const [v, label] of SETS[key].opts) {
        const el = $(setId(prefix, key, v));
        el.checked = lock != null ? v === lock : (st[key] ?? null) === v;
        el.disabled = busy || lock != null;
        if (lock != null && v === lock) note.textContent = T.fixedSet(label);
      }
      note.hidden = lock == null;
    }
  }
  $("set-busy").hidden = !busy;
}

// Model yadda saxlanmır (hər yeni söhbət Sonnet), qalan ayarlar saxlanır
const persistable = (st) => {
  const { model, ...rest } = st;
  return rest;
};

function applySetting(key, v) {
  try {
    if (state.screen === "session" && state.session) {
      (state.chain ?? state.session).setSettings({ [key]: v }); // zəncirdə sonrakı addımlara da keçir
      persistSession();
    }
  } catch {
    return syncSettings();
  }
  state.settings = { ...state.settings, [key]: v };
  store.set("settings", persistable(state.settings));
  syncSettings();
  renderChip($("topic-chip"));
  renderChip($("ses-chip"));
  renderStyleChip($("style-chip"));
}

function openSettings(from, group = "model") {
  state.setFrom = from;
  buildSettings(group);
  $("scrim").hidden = false;
  $("settings").hidden = false;
  syncSettings();
  ($("settings").querySelector("input:checked:not(:disabled)") ?? $("set-done")).focus();
}

function closeSettings() {
  if ($("settings").hidden) return;
  $("scrim").hidden = true;
  $("settings").hidden = true;
  state.setFrom?.focus();
}

// ---------- Hadisələr ----------
function bind() {
  $("welcome-go").addEventListener("click", () => {
    store.set("welcomed", true);
    go("modes");
  });
  $("resume").addEventListener("click", () => go("session"));
  $("lib-btn").addEventListener("click", () => go("library"));
  $("lib-back").addEventListener("click", () => go("modes"));
  $("convo-btn").addEventListener("click", () => go("convos"));
  $("convo-back").addEventListener("click", () => go("modes"));
  $("profile-btn").addEventListener("click", () => go("profile"));
  $("profile-back").addEventListener("click", () => go("modes"));
  initProfileCharts();
  $("lib-q").addEventListener("input", (e) => {
    state.libQ = e.target.value;
    renderLibrary();
  });
  $("topic-back").addEventListener("click", () => go("modes"));
  $("topic-input").addEventListener("input", (e) => (state.topicDraft = e.target.value));
  $("topic-example").addEventListener("click", () => {
    const ta = $("topic-input");
    ta.value = state.topicDraft = topicSubject()?.example.az ?? "";
    ta.focus();
  });
  $("topic-form").addEventListener("submit", startSession);
  $("topic-chip").addEventListener("click", (e) => openSettings(e.currentTarget));
  $("ses-chip").addEventListener("click", (e) => openSettings(e.currentTarget));
  $("style-chip").addEventListener("click", (e) => openSettings(e.currentTarget, "style"));
  $("ses-back").addEventListener("click", () => go("modes"));
  $("dock").addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.pending) state.pending.ctrl.abort();
    else send($("msg").value);
  });
  $("msg").addEventListener("input", autosize);
  $("msg").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer: fine)").matches) {
      e.preventDefault();
      if (!state.pending) send($("msg").value);
    }
  });
  $("wrap").addEventListener("click", onWrap);
  $("ses-steps").addEventListener("click", openChainSteps);
  $("cs-done").addEventListener("click", closeChainSteps);
  $("m-endchain").addEventListener("click", () => {
    closeMenu();
    runCall("finish");
  });
  $("ho-back").addEventListener("click", leaveHandoff);
  $("ho-ret").addEventListener("click", leaveHandoff);
  $("ho-go").addEventListener("click", onHandoffGo);
  $("ho-text").addEventListener("input", (e) => {
    state.handoffDraft = e.target.value;
    updateHandoffCount();
  });
  $("rep-back").addEventListener("click", leaveReport);
  $("rep-copy").addEventListener("click", copyReport);
  $("rep-new").addEventListener("click", newChain);
  $("menu-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    if ($("menu").hidden) openMenu();
    else closeMenu();
  });
  $("m-regen").addEventListener("click", () => {
    closeMenu();
    runCall("regen");
  });
  $("m-undo").addEventListener("click", () => {
    closeMenu();
    try {
      $("msg").value = (state.chain ?? state.session).undo(); // zəncirdə xülasə də köhnəlir
      persistSession();
      Object.assign(state, { error: null, notice: null });
      renderThread(true);
      renderDock();
      autosize();
      $("msg").focus();
    } catch {
      /* geri almaq mümkün deyil */
    }
  });
  $("m-switch").addEventListener("click", () => {
    state.switchTopic = state.session?.topic ?? null;
    go("modes");
  });
  $("m-new").addEventListener("click", newSession);
  $("sum-x").addEventListener("click", leaveSummary);
  $("sum-back").addEventListener("click", leaveSummary);
  $("sum-copy").addEventListener("click", copySummary);
  $("sum-new").addEventListener("click", newSession);
  $("set-done").addEventListener("click", closeSettings);
  $("ses-stage").addEventListener("click", openStages);
  $("stages-done").addEventListener("click", closeStages);
  $("scrim").addEventListener("click", () => {
    closeSettings();
    closeStages();
    closeChainSteps();
  });
  document.addEventListener("click", (e) => {
    if (!$("menu").hidden && !$("menu").contains(e.target)) closeMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("settings").hidden) closeSettings();
    else if (!$("stages").hidden) closeStages();
    else if (!$("chainsteps").hidden) closeChainSteps();
    else if (!$("menu").hidden) {
      closeMenu();
      $("menu-btn").focus();
    }
  });
}

// ---------- Başlanğıc (claude.hot: yeniləmədə vəziyyət itmir) ----------
function snapshot() {
  return {
    v: 1,
    screen: state.screen,
    cat: state.cat,
    modeId: state.modeId,
    topicDraft: state.topicDraft,
    switchTopic: state.switchTopic,
    msgDraft: $("msg").value,
    settings: state.settings,
    session: state.session && !state.chain ? state.session.serialize() : null,
    sessionId: state.sessionId,
    sessionCreatedAt: state.sessionCreatedAt,
    summaryRounds: state.summaryRounds,
    chainPick: state.chainPick,
    chain: state.chain && state.chain.session ? state.chain.serialize() : null,
    chainDbId: state.chainDbId,
    chainCreatedAt: state.chainCreatedAt,
    handoffDraft: state.handoffDraft,
  };
}

function start(data) {
  const d = data && typeof data === "object" ? data : {};
  buildSettings("model");
  $("topic-sets").replaceChildren(...settingRows("tp", SET_GROUPS.style));
  bind();
  const knownCat = (c) => groups.some((g) => g.id === c) || (c === CHAINS_TAB && chainList.length > 0);
  const cat = knownCat(d.cat) ? d.cat : store.get("cat");
  if (knownCat(cat)) state.cat = cat;
  if (d.settings) state.settings = cleanSettings(d.settings);
  const validId = (x) => typeof x === "string" && /^[\w-]{6,80}$/.test(x);
  if (d.chain) {
    try {
      const run = restoreChainRun({ bundle, chains: chainsData, sample: sampleProxy, data: d.chain });
      Object.assign(state, {
        chain: run,
        session: run.session,
        chainDbId: validId(d.chainDbId) ? d.chainDbId : newId(),
        chainCreatedAt: Number(d.chainCreatedAt) || Date.now(),
        handoffDraft: typeof d.handoffDraft === "string" ? d.handoffDraft : null,
      });
    } catch {
      Object.assign(state, { chain: null, session: null });
    }
  } else if (d.session) {
    try {
      state.session = restoreSession({ bundle, sample: sampleProxy, data: d.session });
      state.sessionId = typeof d.sessionId === "string" && /^[\w-]{6,80}$/.test(d.sessionId) ? d.sessionId : newId();
      state.sessionCreatedAt = Number(d.sessionCreatedAt) || Date.now();
      state.summaryRounds = Number.isFinite(d.summaryRounds) ? d.summaryRounds : null;
    } catch {
      state.session = null;
    }
  }
  if (bundle.modes[d.modeId]) state.modeId = d.modeId;
  if (chainById(d.chainPick)) state.chainPick = d.chainPick;
  if (typeof d.topicDraft === "string") state.topicDraft = d.topicDraft;
  if (typeof d.switchTopic === "string") state.switchTopic = d.switchTopic;
  if (typeof d.msgDraft === "string") $("msg").value = d.msgDraft;
  let screen = d.screen;
  const run = state.chain;
  if (["session", "summary", "handoff", "report"].includes(screen) && !state.session) screen = null;
  if (screen === "summary" && (run || !state.session?.summary)) screen = "session";
  if (screen === "handoff" && !(run && run.summaryFresh && !run.isLast && !run.finished)) screen = state.session ? "session" : null;
  if (screen === "report" && !run?.finished) screen = state.session ? "session" : null;
  if (screen === "topic" && !state.modeId && !state.chainPick) screen = null;
  if (!SCREENS.includes(screen)) screen = store.get("welcomed") ? "modes" : "welcome";
  go(screen, { focus: false });
  autosize();
  getSample();
  initLibrary();
  try {
    window.claude?.hot?.snapshot?.(snapshot);
  } catch {
    /* hot yoxdursa da işləyir */
  }
}

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
