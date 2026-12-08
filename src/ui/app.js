// src/ui/app.js — Agora interfeysi.
// Build (scripts/build-app.mjs) bu faylı engine.js və richtext.js ilə bir skriptə birləşdirir;
// import/export sətirləri silinir. Qayda: model və istifadəçi mətni yalnız textContent ilə yazılır.
import { DEFAULTS, LIMITS, MODELS, EFFORTS, modesByCategory, createSession, restoreSession, parseVoices, classifyError } from "../engine.js";
import { parseRich } from "../richtext.js";

// ---------- UI mətnləri (bir yerdə; sonra dil əlavə etmək üçün) ----------
const T = {
  cat: { challenge: "Sınaq", inquiry: "Sual", philosophy: "Fəlsəfə", creative: "Yaradıcı" },
  modesSub: (n, g) => `${n} rejim, ${g} qrup`,
  count: (n) => `${n} rejim`,
  start: "Başla",
  resume: (m, t) => `Davam et: ${m}, “${t}”`,
  auto: "Avto",
  effort: { low: "aşağı", medium: "orta", high: "yüksək" },
  effortName: { low: "Aşağı", medium: "Orta", high: "Yüksək" },
  intensity: { gentle: "Yumşaq", standard: "Standart", hard: "Sərt" },
  length: { short: "Qısa", normal: "Orta", long: "Uzun" },
  sets: { model: "Model", effort: "Effort", intensity: "Ton", length: "Uzunluq", language: "Cavab dili" },
  hintAuto: "Avto seçiləndə rejimə uyğun model işləyir.",
  chipLabel: (s) => `Ayarlar: ${s}`,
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
const SCREENS = ["welcome", "modes", "topic", "session", "summary"];

const SETTING_VALUES = {
  model: [null, ...MODELS.map((m) => m.id)],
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
  settings: cleanSettings(store.get("settings")),
  session: null,
  pending: null,
  error: null,
  notice: null,
  marks: new Map(),
  setFrom: null,
};

const inSession = () => (state.screen === "session" || state.screen === "summary") && state.session;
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
}

function refreshNotes() {
  for (const id of ["modes-note", "topic-note"]) {
    const el = $(id);
    if (aiOff) el.textContent = T.aiOff;
    el.hidden = !aiOff;
  }
}

function renderChip(btn) {
  const st = current();
  const m = MODELS.find((x) => x.id === st.model);
  const parts = [m ? m.label : T.auto];
  if (st.effort) parts.push(T.effort[st.effort]);
  const kids = [];
  parts.forEach((p, i) => {
    if (i) kids.push(h("span", { class: "sep", "aria-hidden": "true" }));
    kids.push(p);
  });
  btn.replaceChildren(...kids, icon("i-chev"));
  btn.setAttribute("aria-label", T.chipLabel(parts.join(", ")));
}

// Rejim seçimi
function renderModes() {
  $("modes-sub").textContent = T.modesSub(bundle.order.length, groups.length);
  $("tabs").replaceChildren(
    ...groups.map((g) =>
      h(
        "button",
        {
          type: "button",
          id: "tab-" + g.id,
          "aria-pressed": String(g.id === state.cat),
          onclick: () => {
            state.cat = g.id;
            store.set("cat", g.id);
            renderModes();
            $("tab-" + g.id).focus();
          },
        },
        T.cat[g.id] ?? g.name.az,
      ),
    ),
  );
  const g = groups.find((x) => x.id === state.cat) ?? groups[0];
  $("group-name").textContent = g.name.az;
  $("group-count").textContent = T.count(g.modes.length);
  $("mode-list").replaceChildren(
    ...g.modes.map((m) =>
      h(
        "button",
        { type: "button", class: "mode", onclick: () => pickMode(m.id) },
        h("span", { class: "name", text: m.name.az }),
        h("span", { class: "tagline", text: m.tagline.az }),
        h("span", { class: "go" }, T.start, icon("i-arrow", "arrow")),
      ),
    ),
  );
  const s = state.session;
  const r = $("resume");
  r.hidden = !(s && s.messages.length > 1);
  if (!r.hidden) $("resume-text").textContent = T.resume(bundle.modes[s.modeId].name.az, s.topic);
  refreshNotes();
}

function pickMode(id) {
  state.modeId = id;
  state.topicDraft = state.switchTopic ?? "";
  go("topic");
}

// Mövzu
function renderTopic() {
  const m = bundle.modes[state.modeId];
  if (!m) return go("modes");
  $("topic-cat").textContent = T.cat[m.category] ?? "";
  $("topic-mode").textContent = m.name.az;
  $("topic-tagline").textContent = m.tagline.az;
  $("topic-label").textContent = m.inputLabel.az;
  const ta = $("topic-input");
  ta.placeholder = m.inputPlaceholder.az;
  ta.maxLength = LIMITS.maxTopicChars;
  ta.value = state.topicDraft;
  $("topic-example").textContent = m.example.az;
  renderChip($("topic-chip"));
  refreshNotes();
}

function startSession(e) {
  e.preventDefault();
  const ta = $("topic-input");
  const topic = ta.value.trim();
  if (!topic) return ta.focus();
  let s;
  try {
    s = createSession({ bundle, modeId: state.modeId, topic, settings: state.settings, sample: sampleProxy });
  } catch (err) {
    const note = $("topic-note");
    note.textContent = err.message;
    note.hidden = false;
    return;
  }
  Object.assign(state, { session: s, switchTopic: null, topicDraft: "", marks: new Map(), error: null, notice: null });
  $("msg").value = "";
  autosize();
  go("session", { focus: false });
  runCall("start");
}

// Sessiya
function renderSession() {
  const s = state.session;
  if (!s) return go("modes");
  $("ses-mode").textContent = bundle.modes[s.modeId].name.az;
  $("ses-topic").textContent = s.topic;
  renderChip($("ses-chip"));
  renderThread(true);
  renderDock();
}

const head = (num, tag) => h("header", {}, h("span", { class: "num", text: num }), h("span", { class: "tag", text: tag }));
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
  if (!s) return;
  const mode = bundle.modes[s.modeId];
  const msgs = s.messages.slice(1); // birinci mesaj təlimat + mövzudur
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
}

function updateStreaming() {
  const p = state.pending;
  const old = $("streaming");
  if (!p || !old || state.screen !== "session") return;
  const th = $("thread");
  const stick = nearBottom(th);
  const blk = aiBlock(bundle.modes[state.session.modeId], p.round, p.text, true);
  blk.id = "streaming";
  old.replaceWith(blk);
  if (stick) th.scrollTop = th.scrollHeight;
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
  $("wrap").disabled = !ok;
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

// Bütün Claude çağırışları buradan keçir: start | send | regen | wrap
async function runCall(kind, arg) {
  const s = state.session;
  if (!s || state.pending) return;
  const ctrl = new AbortController();
  const p = { kind, userText: kind === "send" ? arg : null, text: "", ctrl, round: 0 };
  Object.assign(state, { pending: p, error: null, notice: null });
  if (kind === "wrap") go("summary", { focus: false });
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
      else updateStreaming();
    },
  };
  try {
    let r;
    if (kind === "start") r = await s.start(opts);
    else if (kind === "send") r = await s.send(arg, opts);
    else if (kind === "regen") r = await s.regenerate(opts);
    else r = await s.wrapUp(opts);
    state.pending = null;
    state.notice = noticeFor(r);
  } catch (err) {
    state.pending = null;
    const k = err?.code === "unavailable" ? "unavailable" : classifyError(err);
    if (p.userText && !$("msg").value) $("msg").value = p.userText; // göndərilməyən mətn itmir
    const retry = kind === "send" ? () => send($("msg").value || arg) : () => runCall(kind, arg);
    if (k === "aborted") {
      if (kind === "start") state.error = { kind: "stopped", retry };
      else state.notice = T.stopped;
    } else if (k !== "busy") {
      state.error = { kind: k, message: err?.message ?? "", retry };
    }
    if (kind === "wrap" && state.screen === "summary") go("session", { focus: false });
  }
  if (state.session === s) {
    if (state.screen === "session") {
      renderThread();
      renderDock();
    } else if (state.screen === "summary") renderSummary();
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
  $("sum-body").replaceChildren(text ? renderRich(text) : h("p", { class: "thinking" }, h("span", { class: "spin", "aria-hidden": "true" }), T.sumWait));
  $("sum-copy").hidden = !!p || !s.summary;
  $("sum-new").hidden = !!p;
  $("sum-back").textContent = p ? T.stop : T.backToSession;
}

async function copySummary() {
  const text = state.session?.summary;
  const b = $("sum-copy");
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    b.textContent = T.copied;
  } catch {
    getSelection()?.selectAllChildren($("sum-body"));
    b.textContent = T.copyManual;
  }
  setTimeout(() => (b.textContent = T.copy), 2200);
}

function leaveSummary() {
  if (state.pending?.kind === "wrap") state.pending.ctrl.abort();
  else go("session");
}

function newSession() {
  Object.assign(state, { session: null, switchTopic: null, error: null, notice: null });
  go("modes");
}

// Ayarlar
const SETS = [
  { key: "model", opts: [[null, T.auto], ...MODELS.map((m) => [m.id, m.label])], hint: T.hintAuto },
  { key: "effort", opts: [[null, T.auto], ...EFFORTS.map((e) => [e, T.effortName[e]])] },
  { key: "intensity", opts: Object.entries(T.intensity) },
  { key: "length", opts: Object.entries(T.length) },
  { key: "language", opts: Object.keys(bundle.common.languages).map((k) => [k, k.toUpperCase()]) },
];
const setId = (key, v) => `set-${key}-${v ?? "auto"}`;

function buildSettings() {
  $("set-rows").replaceChildren(
    ...SETS.map((def) =>
      h(
        "fieldset",
        { class: "row" },
        h("legend", { text: T.sets[def.key] }),
        h(
          "div",
          { class: "seg" },
          def.opts.map(([v, label]) => [
            h("input", { type: "radio", name: "set-" + def.key, id: setId(def.key, v), value: v ?? "", onchange: () => applySetting(def.key, v) }),
            h("label", { for: setId(def.key, v), text: label }),
          ]),
        ),
        def.hint ? h("p", { class: "hint", text: def.hint }) : null,
      ),
    ),
  );
}

function syncSettings() {
  const st = current();
  const busy = !!state.pending && !!inSession();
  for (const def of SETS) {
    for (const [v] of def.opts) {
      const el = $(setId(def.key, v));
      el.checked = (st[def.key] ?? null) === v;
      el.disabled = busy;
    }
  }
  $("set-busy").hidden = !busy;
}

function applySetting(key, v) {
  try {
    if (state.screen === "session" && state.session) state.session.setSettings({ [key]: v });
  } catch {
    return syncSettings();
  }
  state.settings = { ...state.settings, [key]: v };
  store.set("settings", state.settings);
  syncSettings();
  renderChip($("topic-chip"));
  renderChip($("ses-chip"));
}

function openSettings(from) {
  state.setFrom = from;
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
  $("topic-back").addEventListener("click", () => go("modes"));
  $("topic-input").addEventListener("input", (e) => (state.topicDraft = e.target.value));
  $("topic-example").addEventListener("click", () => {
    const ta = $("topic-input");
    ta.value = state.topicDraft = bundle.modes[state.modeId].example.az;
    ta.focus();
  });
  $("topic-form").addEventListener("submit", startSession);
  $("topic-chip").addEventListener("click", (e) => openSettings(e.currentTarget));
  $("ses-chip").addEventListener("click", (e) => openSettings(e.currentTarget));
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
  $("wrap").addEventListener("click", () => runCall("wrap"));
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
      $("msg").value = state.session.undo();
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
  $("scrim").addEventListener("click", closeSettings);
  document.addEventListener("click", (e) => {
    if (!$("menu").hidden && !$("menu").contains(e.target)) closeMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("settings").hidden) closeSettings();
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
    session: state.session ? state.session.serialize() : null,
  };
}

function start(data) {
  const d = data && typeof data === "object" ? data : {};
  buildSettings();
  bind();
  const cat = groups.some((g) => g.id === d.cat) ? d.cat : store.get("cat");
  if (groups.some((g) => g.id === cat)) state.cat = cat;
  if (d.settings) state.settings = cleanSettings(d.settings);
  if (d.session) {
    try {
      state.session = restoreSession({ bundle, sample: sampleProxy, data: d.session });
    } catch {
      state.session = null;
    }
  }
  if (bundle.modes[d.modeId]) state.modeId = d.modeId;
  if (typeof d.topicDraft === "string") state.topicDraft = d.topicDraft;
  if (typeof d.switchTopic === "string") state.switchTopic = d.switchTopic;
  if (typeof d.msgDraft === "string") $("msg").value = d.msgDraft;
  let screen = d.screen;
  if ((screen === "session" || screen === "summary") && !state.session) screen = null;
  if (screen === "summary" && !state.session?.summary) screen = "session";
  if (screen === "topic" && !state.modeId) screen = null;
  if (!SCREENS.includes(screen)) screen = store.get("welcomed") ? "modes" : "welcome";
  go(screen, { focus: false });
  autosize();
  getSample();
  try {
    window.claude?.hot?.snapshot?.(snapshot);
  } catch {
    /* hot yoxdursa da işləyir */
  }
}

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
