// Yalnız lokal sınaq üçün (dist/dev.html). Real Claude yoxdur, cavablar saxtadır. index.html-ə düşmür.
// Mesajda söz: "xəta" → rate_limited, "icazə" → not_granted, "uzun" → truncated, "xss" → HTML-li mətn.
(() => {
  const abortErr = () => Object.assign(new Error("aborted"), { code: "aborted" });
  const sleep = (ms, signal) =>
    new Promise((res, rej) => {
      if (signal?.aborted) return rej(abortErr());
      const t = setTimeout(res, ms);
      signal?.addEventListener("abort", () => { clearTimeout(t); rej(abortErr()); }, { once: true });
    });

  async function fakeSample(input, opts = {}) {
    const first = input[0].content;
    const last = input[input.length - 1].content;
    let text;
    if (/The session is ending/.test(last)) {
      text = "**Başladığın yer**\nAzadlıq istədiyini edə bilməkdir.\n\n**Nə dəyişdi**\nİstəyin özünün də kənardan formalaşa biləcəyini gördün.\n\n**Açar fərq**\nManeəsizlik ilə öz istəyinə sahib olmaq eyni deyil.\n<coach clarity=\"4\" evidence=\"2\" logic=\"4\">\n+ “İstəyi də seçmək lazımdır” deyərək tərifini dəqiqləşdirdin.\n- İddialarını bir nümunə ilə dəstəkləmədin.\n> Növbəti dəfə bir konkret həyat nümunəsi ilə gəl.\n</coach>\n<next>\nHansı istəyin həqiqətən sənindir?\nQanunla məhdud azadlıq azadlıqdırmı?\nSeçim çoxaldıqca daha azad oluruqmu?\n</next>";
    } else if (/VOICE FORMAT/.test(first)) {
      text = '<voice name="Praqmatik">Maaş fərqi böyükdürsə və altı aylıq ehtiyatın varsa, risk idarə olunandır.</voice>\n<voice name="Skeptik">İş elanı həmişə real gündəlikdən parlaq görünür. Komanda ilə danışmısan?</voice>\n<voice name="Gələcək sən">Beş il sonra hansına daha çox təəssüflənərsən?</voice>\n<voice name="Moderator">Əsas ayrılıq: sabitlik, yoxsa inkişaf. **Yeni işdə ilk üç ayda nəyi öyrənmək istəyirsən?**</voice>';
    } else if (input.length === 1) {
      text = "Gəl əsas sözdən başlayaq. Sən bu sözü işlədəndə **ilk ağlına gələn** nədir?";
    } else {
      text = `“${last.slice(0, 50)}” dedin. Bəs bunu necə yoxlamaq olar?\n\n- birinci baxış\n- ikinci baxış\n\nSənin fikrin nədir?`;
    }
    // Mərhələli rejim: hər cavabın sonunda işarə (cavab sayı ilə irəliləyir)
    if (/STAGE MARKER/.test(first) && !/The session is ending/.test(last)) text += `\n<stage n="${input.filter((m) => m.role === "assistant").length + 1}"/>`;
    // Gizli qeydli rejim: ilk cavabın əvvəlində <secret> (ekranda görünməməlidir), xülasədə açılır
    if (/HIDDEN NOTES/.test(first) && input.length === 1) text = "<secret>limit: 12%; BATNA: daxili namizəd; maraq: layihə müddəti</secret>\n" + text;
    if (/HIDDEN NOTES/.test(first) && /The session is ending/.test(last)) text = "**Gizli qeyd** (saxta): hədd 12%, alternativ daxili namizəd idi.\n\n" + text;
    // Xəritəli rejimin xülasəsi
    if (/The session is ending/.test(last) && /<map>/.test(last)) text += "\n<map>\nroot: Pul xoşbəxtliyi artırmır\nbranch: Yoxsulluqda pul stresi azaldır və həyatı yüngülləşdirir\nreply: Müəyyən gəlir həddindən sonra bu təsir azalır\nstatus: held\nbranch: Pul vaxt və azadlıq alır\nstatus: open\nbranch: Araşdırmalar gəlirlə məmnuniyyət arasında əlaqə göstərir\nreply: Qəbul edirəm, mən qismən səhvəm\nstatus: conceded\nunresolved: “Xoşbəxtlik” nə ilə ölçülür?\nunresolved: Pulun özü, yoxsa onunla alınan təhlükəsizlik?\nend: Müəyyən gəlirdən sonra pul xoşbəxtliyi az artırır\n</map>";
    if (/xss/i.test(last)) text ='<img src=x onerror="document.title=\'XSS\'"> <b>teq</b> **həqiqi qalın**';
    if (/icazə/i.test(last)) { await sleep(300, opts.signal); throw Object.assign(new Error("not granted"), { code: "not_granted" }); }
    if (/xəta/i.test(last)) { await sleep(300, opts.signal); throw Object.assign(new Error("Saxta limit"), { code: "rate_limited" }); }
    await sleep(500, opts.signal);
    let out = "";
    for (const piece of text.match(/[\s\S]{1,5}/g)) {
      await sleep(18, opts.signal);
      out += piece;
      opts.onText?.({ text: out, delta: piece });
    }
    window.__fakeCalls = (window.__fakeCalls || []).concat([{ model: opts.model ?? null, effort: opts.effort ?? null, modelTier: opts.modelTier ?? null }]);
    return { text: out, truncated: /uzun/i.test(last), modelApplied: opts.model ?? null };
  }

  // Saxta db (localStorage-da, "agora.fakedb"): yalnız app-ın istifadə etdiyi hissə. ?nodb → db yoxdur.
  const KEY = "agora.fakedb";
  let docs = {};
  try { docs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { docs = {}; }
  const listeners = new Set();
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify(docs)); } catch { /* yox */ }
    setTimeout(() => listeners.forEach((fn) => fn()), 30);
  };
  const meta = { fromCache: false, hasPendingWrites: false };
  const snap = (path) => ({ id: path.split("/").pop(), exists: path in docs, data: () => (path in docs ? Object.freeze({ ...docs[path] }) : undefined), metadata: meta });
  const docRef = (path) => ({
    id: path.split("/").pop(),
    path,
    get: async () => snap(path),
    set: async (d) => { docs[path] = JSON.parse(JSON.stringify(d)); persist(); },
    update: async (d) => { if (!(path in docs)) throw Object.assign(new Error("missing"), { code: "invalid_argument" }); Object.assign(docs[path], d); persist(); },
    delete: async () => { delete docs[path]; persist(); },
  });
  const query = (path, order, lim) => {
    const run = () => {
      let list = Object.keys(docs).filter((p) => p.startsWith(path + "/") && !p.slice(path.length + 1).includes("/")).map(snap);
      if (order) list.sort((a, b) => { const x = a.data()[order[0]], y = b.data()[order[0]]; return (x < y ? -1 : x > y ? 1 : 0) * (order[1] === "desc" ? -1 : 1); });
      if (lim) list = list.slice(0, lim);
      return { docs: list, size: list.length, empty: !list.length, metadata: meta, docChanges: () => [] };
    };
    return {
      path,
      orderBy: (f, dir = "asc") => query(path, [f, dir], lim),
      limit: (n) => query(path, order, n),
      get: async () => run(),
      onSnapshot: (next) => { const fn = () => next(run()); listeners.add(fn); setTimeout(fn, 200); return () => listeners.delete(fn); },
      doc: (id) => docRef(`${path}/${id}`),
    };
  };
  const fakeDb = { collection: (p) => query(p), doc: (p) => docRef(p) };
  const fakeUser = { id: async () => "dev-user", isOwner: async () => true };
  const noDb = location.search.includes("nodb");
  const caps = { sample: fakeSample, db: noDb ? null : fakeDb, user: noDb ? null : fakeUser };
  window.claude = { use: async (name) => caps[name] ?? null };
})();
