# CLAUDE.md — Düşüncə rejimləri app-ı

İş adı: `thinking-modes-app`. 37 düşüncə/müzakirə rejimi (8 qrup) və 6 zəncir olan app. Claude içində artifact kimi işləyir; müzakirələr və cavablar app-ın içində `sample` (Claude çağırışı) ilə gedir, söhbət pəncərəsində yox.

## Hər sessiyanın əvvəlində
1. `PLAN.md` oxu (qısadır). "Növbəti addım"dan davam et.
2. Yalnız lazım olan faylı oxu. Bir rejim üzərində işləyirsənsə yalnız `modes/<id>.md`; bütün rejimləri bir yerdə oxuma.
3. İstifadəçi ilə Azərbaycan dilində danış. Texniki terminlər ingiliscə qala bilər.

## Sərt qaydalar
- İnterfeysi (UI) müzakirəsiz QURMA. Əvvəl `docs/ui-discussion.md` protokolu: istifadəçinin öz təklifləri → seçimli suallar → hər seçim üçün kiçik nümunə → qərar `design/decisions.md`-də. Qərarlar bağlanmamış UI kodu yazma.
- UI-nın vizual icrası `frontend-design` skill ilə, yalnız qərarlar bağlandıqdan sonra.
- İstifadəçiyə uzun cavab yazdırma: seçimli suallar (AskUserQuestion) və nümunə önizləmələri ver.
- Rejim məzmunu (promptlar) yalnız `modes/*.md`-dədir. Kodun içinə köçürmə. `npm run build:modes` bundle yaradır (`dist/`).
- Model mətni və istifadəçi mətni HEÇ VAXT `innerHTML` ilə yazılmır (`textContent` və ya escape).
- Artifact qaydaları: `docs/architecture.md`. Yayımlamazdan əvvəl `mcp__claude-artifacts__guide` oxu və `describe_capabilities` ilə db/user/dictation/tts qaydalarını yoxla (runtime contract dəyişə bilər).

## Komandalar
- `npm test` — mühərrik və rejim testləri (real Claude çağırılmır, `sample` saxtadır).
- `npm run build:modes` — `modes/` → `dist/modes.bundle.json`.
- `npm run build:chains` — `chains/chains.json` doğrulaması → `dist/chains.json`.
- `npm run build` — tək fayl `dist/index.html` (artifact; rejimlər + zəncirlər daxil) + `dist/dev.html` (saxta Claude ilə lokal sınaq; yayımlanmır). Önizləmə: `.claude/launch.json` → `app` (port 8766) və ya `app-alt` (8768, 8766 məşğul olanda); sonra `/dev.html`.

## İş qaydası
- Hər addımdan sonra `PLAN.md`-də "İrəliləyiş jurnalı" və "Növbəti addım"ı yenilə.
- Hər dəyişiklikdən sonra `npm test`.
- Token qənaəti: kiçik düzəlişlər `Edit` ilə, faylı yenidən yazma. Böyük çıxışları (bundle, uzun test logu) tam oxuma, yalnız xəta və ya xülasəyə bax.
- Nümunə/mockup faylları `design/mockups/` qovluğunda, kiçik və tək-tək yaradılır.

## Fayl xəritəsi
- `PLAN.md` — məqsəd, qərarlar, mərhələlər, növbəti addım
- `docs/architecture.md` — artifact runtime faktları, `sample` istifadəsi, məlumat modeli
- `docs/ui-discussion.md` — UI müzakirə protokolu və qərar sahələri
- `docs/testing.md` — test qatları, əl ilə QA, kənar hallar
- `design/decisions.md` — UI qərar jurnalı (müzakirədən sonra doldurulur; zəncirlər H1–H5, Profil və nümunə dialoq I1–I2, simulyatorlar J1–J4)
- `design/mockups/` — `agora-screens.html` (əsas ekranlar), `chains-options.html` (seçilmiş zəncir ekranları), `profile-sample-options.html` (seçilmiş Profil və nümunə dialoq, I1–I2), `simulators-options.html` (seçilmiş simulyator, komissiya, qeyd, J1–J4)
- `modes/` — 37 rejim (`_common.md`, `_index.json`, `<id>.md`)
- `chains/chains.json` — 6 hazır zəncir (rejimlərin ardıcıllığı + `handoff`); spesifikasiya `docs/chains.md`
- `PLAN-ADDITIONS.md` — 7 rejim + zəncir paketinin planı (əl sınaqları 7-ci bölmə, UI sualları 10-cu bölmə)
- `src/engine.js` — UI-dan asılı olmayan nüvə (prompt yığımı, sessiya, tarixçə, xəta təsnifatı, çoxsəsli parse, model/effort)
- `src/chain.js` — zəncir icrası (`createChainRun`, `restoreChainRun`, `buildStepTopic`, `validateChains`; keçid: `summarize()` + `next(opts, { baton })`); UI-da istifadə olunur ("Zəncirlər" tabı, keçid və hesabat ekranları)
- `src/stats.js` — Profil statistikası (`computeProfile`: saylar, ballar, qruplar, aktivlik, son məsləhət); yalnız `db` indeksindən
- `src/richtext.js` — model mətni → təhlükəsiz bloklar (abzas, qalın, siyahı, başlıq)
- `src/ui/` — `template.html`, `styles.css`, `app.js` (build bunları birləşdirir)
- `scripts/build-app.mjs` — artifact build; `scripts/dev-fake-claude.js` — lokal saxta `sample`
- `scripts/build-modes.mjs` — `modes/` doğrulama və bundle; `scripts/build-chains.mjs` — zəncir doğrulaması
- `tests/` — `engine.test.mjs`, `modes.test.mjs`, `chain.test.mjs`, `new-modes.test.mjs`, `pack3-modes.test.mjs`, `stats.test.mjs`
