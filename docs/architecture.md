# Arxitektur və artifact runtime faktları

Runtime contract 0.2.107 üzrə yoxlanılıb (2026-12-08). Dəyişə bilər: yayımlamazdan əvvəl `describe_capabilities` ilə təzələ.

## Ümumi görünüş
```
modes/*.md ──build──► dist/modes.bundle.json ──► index.html (artifact)
                                                   │
                       src/engine.js ──────────────┤   UI (müzakirədən sonra)
                       createSession / send / wrapUp
                                                   │
                                  claude.use("sample") ──► Claude (istifadəçinin limiti)
                                  claude.use("db"/"user") ──► tarixçə (sonra)
```

## Artifact
- Səhifə özündə kifayət edən HTML-dir (çox fayl da ola bilər, giriş: `index.html`). Yayım alətləri: `mcp__claude-artifacts__*`.
- Ardıcıllıq: `guide` (pages, design) oxu → yayımla (`publish_files` və ya `publish_version`) → `declare_capabilities` (yeni səhifədə yayımdan SONRA; mövcud səhifəyə yeni capability əlavə edəndə declare ƏVVƏL, sonra kod).
- Yeni artifact yaratmazdan əvvəl `list_types` çağır (qayda).
- Capabilities (bu app üçün): `sample` (məcburi), `db` + `user` (tarixçə), istəyə görə `dictation`, `tts`, `downloads`, `desktop`. `db`, `user`, `dictation`, `downloads` üçün istifadə qaydasını `describe_capabilities(capability)` ilə oxu, əzbərdən yazma.
- Brauzer yaddaşı (localStorage) etibarsızdır: try/catch ilə, yalnız yüngül şeylər üçün. Əsas yaddaş `db`.
- Model/istifadəçi mətni markup deyil: `textContent` istifadə et və ya `& < > " '` escape et. Link yalnız `https://` ilə başlayırsa.

## `sample` (yoxlanılıb)
- Elan: `capabilities: { sample: {} }`. Qəbul: `const sample = await claude.use("sample")`; `null` → AI düymələrini gizlət.
- Çağırış: `await sample(input, opts)` → `{ text, truncated }`.
  - `input`: string və ya `[{ role: "user"|"assistant", content }]` (user ilə bitməlidir).
  - Yaddaşsızdır: hər çağırışda təlimat + məlumat + format göndərilir. `src/engine.js` tam mesaj massivini özü yığır.
  - `opts`: `onText({ text, delta })` (`text` BÜTÖV cavabdır: əlavə etmə, təyin et; mətn gələnə qədər "Thinking..."), `signal` (hər çağırış üçün yeni `AbortController`), `modelTier` (`quick|default|complex`), `cache` (çat üçün `false`; engine bunu edir), `tools`, `images`.
  - `model` həmişə ötürülür: default `DEFAULT_MODEL` (`claude-sonnet-5-5`, istifadəçinin seçimi, `design/decisions.md` K1); hər yeni söhbət onunla başlayır, model `localStorage`-a yazılmır; köhnə saxlanmış `null` (Avto) bərpada Sonnet olur. `effort` yalnız seçiləndə (`null` = Avto). Model işləməsə runtime `modelTier`-ə qayıdır; cavabdakı `modelApplied` UI-da göstərilir. Model siyahısı: `MODELS` (`src/engine.js`), effort: `low|medium|high`.
- Xətalar: reject olur `{ code, message, text? }`. `not_granted` → AI funksiyasını gizlət/izah et; `rate_limited` → gözlə, heç vaxt dövrə salma. `classifyError()` bunları `consent` / `rate_limit` / `aborted` / `busy` / `other`-ə çevirir.
- İlk çağırış istifadəçidən icazə istəyir → klik və ya sabit yüklənmə anında çağır.
- Hər çağırış istifadəçinin Claude limitindən çıxır.

## Prompt yığımı (`src/engine.js`)
Birinci user mesajı = `preamble` + `MODE` (rejim promptu) + (çoxsəslidirsə `voiceFormat`) + `SETTINGS` (intensivlik, uzunluq, dil) + `<topic>` + "Begin the session now". Sonrakı mesajlar `user`/`assistant` növbələşir. Tarixçə `maxChars`-dan uzun olarsa ən köhnə (assistant, user) cütləri atılır; birinci mesaj həmişə qalır.

## Çoxsəsli çıxış
`panel` və `persona-debate` cavabları `<voice name="Ad">…</voice>` teqləri ilə gəlir; moderator həmişə `name="Moderator"` (app tərcümə edir). `parseVoices(text)` axın zamanı yarımçıq teqləri də düzgün işləyir.

## Məlumat modeli
Hamısı şəxsi: `data/users/<await user.id()>/lists/...` (başqa baxan, sahib də daxil, oxuya bilmir).
```
lists/summaries/<sessionId>   indeks (v:2): { modeId, category, topic, rounds, summary|null, summaryRounds, scores{clarity,evidence,logic}|null, language, createdAt, updatedAt }
lists/sessions/<sessionId>    mətn: compactData(session.serialize()) — birinci (təlimat) mesajı atılır, compact:true
lists/summaries/<chainId-uuid> zəncir indeksi: { kind:"chain", chainId, category:"chain", topic, rounds, step, steps, summary|null, report|null, scores:null, language, createdAt, updatedAt }
lists/sessions/<chainId-uuid>  zəncir mətni: run.serialize(), hər addımın data-sı compactData ilə (ətraflı: docs/chains.md, "UI-da icra")
```
- `summary` varsa sənəd "Xülasələr" panelində, yoxdursa "Söhbətlər" panelində (bitməmiş) görünür. (Ad tarixi səbəbdən `summaries`-dir; v:1 sənədlərdə yalnız xülasə sahələri var.)
- Yazma: hər uğurlu çağırışdan (start/send/regen/wrap), geri almadan və ayar dəyişikliyindən sonra `persistSession()`: əvvəl indeks, sonra mətn, ardıcıl zəncirdə (bir sənədə eyni anda bir yazı). Mətn 200k simvoldan uzundursa ən köhnə dövrlər atılır.
- Oxuma: indeksə bir dəfə `orderBy("updatedAt","desc").limit(500).onSnapshot`, 10 s taymer. Mətn yalnız davam edəndə `doc(id).get()` ilə oxunur → `restoreSession` (compact-ı tanıyır, formatı yoxlayır).
- Silmə: indeks + mətn. `unavailable` olanda bir dəfə təkrar.

## Xülasə formatı (məşqçi rəyi, növbəti suallar)
`modes/_common.md` → `wrapUpTail`: model xülasədən sonra `<coach clarity="N" evidence="N" logic="N">` (+ / − / > sətirləri) və `<next>` (sətir başına sual) blokları yazır. `parseWrapUp(text)` → `{ body, coach, next }`; axın zamanı yarımçıq bloklar gizlədilir, bloksuz köhnə xülasələr olduğu kimi göstərilir.

## Nümunə dialoq (kartda "Nümunə")
Rejim faylında `## dialog`: düz 3 sətir `- sən: …` / `- ai: …` / `- sən: …` (AZ, hər biri ≤140 simvol, build yoxlayır). Bundle-da `dialog: [{ role: "user" | "ai", text: { az } }]`. Yalnız UI üçündür: modelə getmir (`buildInstructions` onu oxumur; ad `sample` deyil, çünki o, Claude çağırışının adıdır). Kartda `textContent` ilə yazılır; açıq kartlar tab dəyişəndə açıq qalır (yaddaşda, saxlanmır). Mətn rejimin real açılış davranışına uyğun olmalıdır: promptu dəyişəndə nümunəni də yoxla.

## Profil (I1)
`src/stats.js` → `computeProfile(items, { now, categoryOf })`: yalnız `db` indeksindən (əlavə Claude sorğusu yoxdur). Söhbət sayı, bu həftə, ardıcıl günlər (yaradılma və ya son yenilənmə günü, yerli tarix), son 10 ballı xülasənin balları (son 5-in ortası, əvvəlki 5 ilə fərq), qruplar (zəncir sayılmır; `categoryOf` rejim başqa qrupa köçübsə bundle-dakını verir), son 10 həftənin gün sayları (bazar ertəsindən), ən güclü / zəif bal, məşqçinin son `→` məsləhəti (`parseWrapUp`). UI: üst paneldə mərcan dairə (`db` yoxdursa gizli), `#s-profile`. Qrafiklər SVG/HTML, real piksel enində (ResizeObserver); ipucu siçan, toxunuş və klaviatura (oxlar) ilə, ekran oxuyucu üçün `#prof-live` və gizli bal cədvəli. Aktivlik rəng pilləsi `--heat-1..3` (dataviz validatoru ilə yoxlanılıb). Xülasələr panelindəki köhnə statistika bloku çıxarıldı.

## Gizli işarələr (mərhələ və gizli qeyd)
- Mərhələ: rejimdə `## stages` → təlimata `stageFormat`; model hər cavabın sonunda `<stage n="K"/>` yazır.
- Gizli qeyd: rejimdə `secret: true` → təlimata `secretFormat`; model ilk cavabın əvvəlində bir dəfə `<secret>…</secret>` yazır (ingiliscə, ≤120 söz). Nümunə: Danışıqlar (hədd, BATNA), Rəqib oyunu (rəqibin planı), Kalibrləmə (cavab açarı). Çoxsəsli rejimdə dəstəklənmir.
- Hər ikisini `splitStage(text, { streaming })` ekrandan gizlədir (yalnız tək səsli rejimlər). Gizli qeyd tarixçədə və `db`-dəki sessiya mətnində qalır, çünki model hər dövrdə onu görməlidir. `trimForSend` köhnə cavabları atanda içlərindəki gizli qeydi birinci mesajın sonuna əlavə edir. Xülasədə rejimin `wrapUp`-ı qeydi açıq mətnlə açır; `parseWrapUp` `<secret>` teqini atır, məzmunu saxlayır.

## Qiymət və keyfiyyət
- `modelTier` rejim faylında (`quick` yalnız rubber-duck; çoxsəsli və dərin tənqid rejimləri `complex`).
- Cavab uzunluğu parametri `short` default: həm mobil, həm limit üçün.
- Uzun mətn: `truncated: true` gələndə "Davam et" imkanı ver.

## Build
`npm run build` (`scripts/build-app.mjs`): `src/ui/template.html` içinə `styles.css`, bundle JSON (`id="bundle"`), doğrulanmış `chains/chains.json` (`id="chains"`; hər ikisində `<` escape olunur) və bir IIFE skript (`engine.js` + `chain.js` + `richtext.js` + `ui/app.js`, import/export silinir) yazılır → `dist/index.html`. `dist/dev.html` eynidir, üstəlik `scripts/dev-fake-claude.js` (saxta `window.claude`) ilə: lokal sınaq üçün, yayımlanmır.

Yayım: `publish_files` (`dist/index.html` → `index.html`), sonra yalnız yeni capability lazım olanda `declare_capabilities`. Artifact: https://claude.ai/artifact/KHJXhFchW5ggi5HfnmwZxm (slug `940b32ee-def2-4540-ada1-84aaf1f2f8f2`), declare: `{ sample: {}, db: {}, user: {} }` (yeni capability: əvvəl declare, sonra kodu yayımla).

Son yayım: versiya `1796782439-aed1` (2026-12-09, zəncir ekranları). Lokal önizləmə: `.claude/launch.json` → `app` (8766) və ya `app-alt` (8768, 8766 başqa sessiyada məşğul olanda); `dev.html`-ə keç.

UI faktları: tema `data-theme` ilə görünüşdən gəlir (öz keçid yoxdur); `claude.hot.snapshot` sessiyanı və zənciri yenidən yayımlamada saxlayır; ekranlar: welcome, modes, topic, session, summary, library, convos, handoff (zəncir keçidi), report (zəncir hesabatı); brauzer yaddaşı (`agora.*`) yalnız ayarlar, seçilmiş qrup və "giriş görüldü" üçündür.
