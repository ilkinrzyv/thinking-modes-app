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
      text = "**Başladığın yer**\nAzadlıq istədiyini edə bilməkdir.\n\n**Nə dəyişdi**\nİstəyin özünün də kənardan formalaşa biləcəyini gördün.\n\n**Açar fərq**\nManeəsizlik ilə öz istəyinə sahib olmaq eyni deyil.\n\n**Düşünməyə davam**\n- Hansı istəyin həqiqətən sənindir?\n- Qanunla məhdud azadlıq azadlıqdırmı?\n- Seçim çoxaldıqca daha azad oluruqmu?";
    } else if (/VOICE FORMAT/.test(first)) {
      text = '<voice name="Praqmatik">Maaş fərqi böyükdürsə və altı aylıq ehtiyatın varsa, risk idarə olunandır.</voice>\n<voice name="Skeptik">İş elanı həmişə real gündəlikdən parlaq görünür. Komanda ilə danışmısan?</voice>\n<voice name="Gələcək sən">Beş il sonra hansına daha çox təəssüflənərsən?</voice>\n<voice name="Moderator">Əsas ayrılıq: sabitlik, yoxsa inkişaf. **Yeni işdə ilk üç ayda nəyi öyrənmək istəyirsən?**</voice>';
    } else if (input.length === 1) {
      text = "Gəl əsas sözdən başlayaq. Sən bu sözü işlədəndə **ilk ağlına gələn** nədir?";
    } else {
      text = `“${last.slice(0, 50)}” dedin. Bəs bunu necə yoxlamaq olar?\n\n- birinci baxış\n- ikinci baxış\n\nSənin fikrin nədir?`;
    }
    if (/xss/i.test(last)) text = '<img src=x onerror="document.title=\'XSS\'"> <b>teq</b> **həqiqi qalın**';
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

  window.claude = { use: async (name) => (name === "sample" ? fakeSample : null) };
})();
