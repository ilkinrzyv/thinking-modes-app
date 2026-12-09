# Layihə planı: Düşüncə rejimləri app-ı (iş adı)

## Məqsəd
İstifadəçinin öz düşüncəsini itiləməsi üçün 37 müzakirə/düşüncə rejimi olan app. Rejim seçilir, mövzu yazılır, bütün müzakirə app-ın içində gedir. App Claude-un içində artifact kimi işləyir və cavabları `sample` capability ilə alır (söhbət pəncərəsində yox).

## Qərarlar (artıq qəbul olunub)
- Platforma: Claude artifact (HTML səhifə). Claude çağırışı: `sample`. Yaddaş: `db` + `user` (tarixçə üçün, sonra).
- 37 rejim, 8 qrup (aşağıdakı cədvəl) + 6 zəncir (`chains/chains.json`, `docs/chains.md`). Rejim = məlumat: `modes/<id>.md`. Yeni rejim əlavə etmək = bir fayl + `_index.json`-a bir sətir.
- İnterfeys birbaşa qurulmur. Əvvəl Claude Code istifadəçi ilə UI-ı müzakirə edir (istifadəçinin öz təklifləri olacaq). Müzakirə seçimlərlə və əvvəlcə nümunələr göstərilməklə aparılır.
- Vizual dizayn `frontend-design` skill ilə icra olunur (qərarlar bağlandıqdan sonra).
- Token qənaəti üçün UI-dan asılı olmayan hər şey artıq hazırdır: plan, rejim promptları, mühərrik, testlər.
- Rejim promptları ingiliscədir (daha etibarlı davranış), cavab dili isə parametrdir (default: Azərbaycan dili).
- App adı: **Agora**. UI qərarları bağlanıb: `design/decisions.md` (referans üslub: krem fon, mərcan aksent, tünd kartlar, dairə motivləri).
- Model və effort seçimi debat səhifəsində (üst çip + alt pəncərə). Avto = rejimin `modelTier`-i.
- Kod GitHub-da (public): https://github.com/ilkinrzyv/thinking-modes-app. Hər mərhələdən sonra commit + push.

## Rejimlər
| № | id | Ad | Kateqoriya | İstifadəçi gətirir | Çoxsəs | Tier |
|---|----|----|-----------|--------------------|--------|------|
| 1 | devils-advocate | Şeytanın vəkili | challenge | iddia | – | default |
| 2 | steelman | Steelman | challenge | əks mövqe | – | default |
| 3 | red-team | Red team | challenge | plan / ideya | – | complex |
| 4 | cross-examination | Çarpaz sorğu | challenge | izahat / iddia | – | default |
| 5 | fallacy-hunter | Məntiq səhvləri ovçusu | challenge | arqument mətni | – | complex |
| 6 | socratic | Sokratik | inquiry | sual / inam | – | default |
| 7 | feynman | Feynman | inquiry | anlayış | – | default |
| 8 | five-whys | 5 niyə | inquiry | problem | – | default |
| 9 | teach-back | Teach-back | inquiry | öyrənmə mövzusu | – | default |
| 10 | dialectic | Dialektika | philosophy | tezis | – | complex |
| 11 | thought-experiment | Fikir təcrübəsi | philosophy | prinsip / sual | – | default |
| 12 | persona-debate | Persona debatı | philosophy | mövzu + 2 persona | bəli | complex |
| 13 | panel | Panel | philosophy | sual / qərar | bəli | complex |
| 14 | brainstorm-scamper | Brainstorm və SCAMPER | creative | məsələ | – | default |
| 15 | analogy | Analogiya | creative | anlayış | – | default |
| 16 | rubber-duck | Rubber duck | creative | problem | – | quick |
| 17 | pre-mortem | Pre-mortem | decision | layihə / plan | – | default |
| 18 | inversion | Inversion | decision | məqsəd / problem | – | default |
| 19 | second-order | İkinci dərəcəli düşüncə | decision | qərar | – | complex |
| 20 | six-hats | Altı papaq | decision | məsələ / qərar | – | default |
| 21 | first-principles | First principles | decision | problem / "belədir" qəbulu | – | default |
| 22 | judge | Hakim | challenge | mübahisə (bir tərəfin hesabı) | – | complex |
| 23 | belief-update | İnamı yenilə | inquiry | inam + faiz | – | complex |
| 24 | ruthless-competition | Amansız rəqabət | strategy | rəqabət / mübarizə | – | default (ton kilidli: hard) |
| 25 | hard-conversation | Çətin söhbət | practice | söhbət + qarşı tərəf | – | default |
| 26 | interviewer | Müsahibəçi | practice | vəzifə + təcrübə | – | default |
| 27 | defense-committee | Müdafiə komissiyası | practice | iş (mövzu, iddia, metod) | bəli | complex |
| 28 | mentor | Mentor | self | məqsəd / vəziyyət | – | default |
| 29 | future-self | Gələcək özün | self | qərar + iki yol | – | default |
| 30 | formal-debate | Formal debat | challenge | mövzu + tərəf | – | complex |
| 31 | fermi | Fermi təxmini | inquiry | bilinməyən rəqəm | – | default |
| 32 | calibration | Kalibrləmə | inquiry | sualların sahəsi | – | default (gizli qeyd) |
| 33 | ideological-turing | İdeoloji Türinq testi | philosophy | qarşı olduğun mövqe | – | default |
| 34 | ethics-lab | Etika laboratoriyası | philosophy | dilemma | bəli | complex |
| 35 | war-game | Rəqib oyunu | strategy | rəqabət vəziyyəti | – | complex (gizli qeyd) |
| 36 | scenario-planning | Ssenari planlaması | strategy | qərar / plan + üfüq | – | default |
| 37 | negotiation | Danışıqlar | practice | danışıq + qarşı tərəf | – | default (gizli qeyd) |

Cədvəldə nömrə əlavə olunma sırasıdır; kataloq sırası `modes/_index.json`-dadır.

Kateqoriyalar (klassik-akademik adlar; tab adı mötərizədə): challenge = Tənqid və sınaq (Tənqid); inquiry = İdrak və öyrənmə (İdrak); philosophy = Fəlsəfə və dialektika (Fəlsəfə); creative = Yaradıcılıq və aydınlıq (Yaradıcılıq); decision = Qərar və planlama (Qərar); strategy = Strategiya və rəqabət (Strategiya); practice = Simulyasiya və məşq (Simulyasiya); self = Özünüdərk və inkişaf (Özünüdərk).
Hər rejimin kartında iki izah sətri var: `when.az` ("Nə vaxt") və `gain.az` ("Nə alırsan"), hər biri ≤70 simvol.
Tier dəyərləri başlanğıcdır; real sınaqdan sonra dəyişdir.

## Mərhələlər
- [x] 0. Hazırlıq: plan, rejim spesifikasiyaları, mühərrik, build skripti, testlər (Claude söhbətində hazırlandı)
- [x] 1. UI müzakirəsi (`docs/ui-discussion.md` protokolu) → `design/decisions.md`
- [x] 2. Vizual istiqamət: istifadəçi referans üslubu seçdi → `frontend-design` ilə nümunə ekranlar (`design/mockups/agora-screens.html`), təsdiqləndi
- [x] 3. Skelet: bundle → artifact (`index.html`), işləyən sessiya. Pilot rejimlər (QA fokusu): Sokratik, Şeytanın vəkili, Panel
- [~] 4. Bütün 37 rejim + xülasə (wrapUp) + parametrlər: kodda hazırdır (UI generikdir, hamısı açıqdır); real Claude ilə yoxlanmayıb
- [x] 5. Yaddaş (`db`): xülasələr paneli (kateqoriyalar, axtarış, statistika), söhbətlər paneli (bitməmiş söhbətlər, davam etmə), məşqçi rəyi + ballar, növbəti suallardan yeni söhbət. Qalır: `.md` ixracı (`downloads`)
- [ ] 6. QA: hər rejim üçün `checks` (`docs/testing.md`). 2026-12-08: istifadəçi avtomatik yoxlama ekranını istəmədi; QA yalnız istifadəçinin öz istifadəsindən gələn rəylə aparılır
- [~] 7. Yayım: artifact yayımlandı, `sample` declare olundu (contract 0.2.107). Real Claude ilə mobil yoxlama qalır
- [ ] Sonra (istəyə görə): `dictation` (səsli yazı), `tts`, `desktop`, paylaşma

## İrəliləyiş jurnalı
- 2026-12-08: Layihə qovluğu hazırlandı. 17 rejim `modes/`-də yazıldı. `src/engine.js` və `scripts/build-modes.mjs` yazıldı, testlər keçir. UI və artifact build-i qəsdən yazılmayıb (müzakirə gözləyir).
- 2026-12-08: Layihə `Desktop/Debat` qovluğuna açıldı. `npm test` 32/32 keçir, `build:modes` OK. UI müzakirəsi başladı (istifadəçinin təklifləri gözlənilir).
- 2026-12-08: UI müzakirəsi bitdi: bütün sahələr `design/decisions.md`-də. App adı Agora. Engine-ə model/effort ayarı əlavə olundu. Repo GitHub-a çıxarıldı.
- 2026-12-08: `frontend-design` ilə 7 nümunə ekran (`design/mockups/agora-screens.html`): giriş, rejim seçimi, mövzu, debat, panel, ayarlar, xülasə. 375px-də yoxlanıldı. İstifadəçi təsdiqi gözlənilir.
- 2026-12-08: Stoa istiqaməti (3 istiqamətdən seçilmişdi) istifadəçiyə uyğun gəlmədi; birinci variant (referans üslubu) olduğu kimi bərpa edildi. Stoa və 3 istiqamət git tarixçəsindədir (commit `80ff04e`). İstifadəçi təsdiqi gözlənilir.
- 2026-12-08: Birinci variant təsdiqləndi. Mərhələ 3: `src/ui/` (template, styles, app), `src/richtext.js` (təhlükəsiz markdown alt çoxluğu), `scripts/build-app.mjs` (tək fayl `dist/index.html` + saxta Claude ilə `dist/dev.html`). 51 test keçir. `dev.html`-də bütün axınlar yoxlanıldı (başlat, axın, göndər, dayandır, xəta+təkrar, geri al, yenidən yarat, model/effort dəyişmə, Panel səsləri, xülasə, XSS mətni, açıq/tünd tema, 375px). Artifact yayımlandı: https://claude.ai/artifact/KHJXhFchW5ggi5HfnmwZxm (slug `940b32ee-def2-4540-ada1-84aaf1f2f8f2`), `sample` declare olundu.
- 2026-12-08: İstifadəçi real Claude ilə sınadı: "yaxşı işləyir". Xülasələr paneli əlavə olundu (`db` + `user`, yol `data/users/<id>/lists/summaries/<sessionId>`, yalnız sahibi görür). Qərarlar: üst paneldə "Xülasələr" düyməsi + say, kateqoriyalar alt-alta bölmələr, avtomatik saxlama (eyni sessiyanın yeni xülasəsi köhnəni əvəz edir), qutu başlığı = mövzu + rejim, dövr, tarix. `dev.html`-də saxta db ilə yoxlanıldı (saxlama, əvəzetmə, açıb-bağlama, silmə təsdiqi, yenidən yükləmədə qalma, db olmayanda izah). Yayımlandı (versiya `1796710429-02c0`).
- 2026-12-08: İstifadəçi seçdi: məşqçi rəyi (1–5 ballar), növbəti suallardan yeni söhbət, söhbəti saxla və davam et (ayrıca "Söhbətlər" düyməsi və paneli), paneldə axtarış və statistika; arqument xəritəsi sonraya qaldı, avtomatik QA istənmədi. `_common.md`-yə `wrapUpTail` (`<coach>`, `<next>`) əlavə olundu; engine: `parseWrapUp`, `compactData`, bərpada yoxlama; `parseVoices`-də sonda `<` ilə başlayan adi mətnin silinməsi xətası düzəldildi. 57 test. `dev.html`-də yoxlanıldı, yayımlandı (versiya `1796711468-2288`).
- 2026-12-08: İstifadəçi rəyi: "hansı rejim nə üçündür, başa düşülmür". Rejim kartlarında köhnə tagline əvəzinə iki sətir: "Nə vaxt:" (`when.az`) və "Nə alırsan:" (`gain.az`), 17 rejimin hamısına yazıldı; tagline mövzu ekranında qalır. Kateqoriyalar məqsədə görə adlandırıldı (Fikrini sına / Öyrən və anla / Qərar və perspektiv / İdeya və aydınlıq). İngiliscə rejim adları qalır (istifadəçi seçdi). Peşəkarlaşdırma təkliflərindən istifadəçi yalnız kateqoriya adlarını seçdi; "Mənə rejim seç" köməkçisi, ilk açılışda tanıtım və `.md` ixracı seçilmədi. `build-modes` `when`/`gain`-i tələb edir (≤70 simvol). 57 test, 375px-də yoxlanıldı, yayımlandı (versiya `1796712273-4062`).
- 2026-12-08: İstifadəçi seçdi (təkliflər 1 və 3): **arqument xəritəsi** və **mərhələ göstəricisi** (qərarlar D6, D7). Xəritə: xülasə ilə birlikdə (əlavə çağırış yox), ağac görünüşü, 10 mübahisə rejimində; `_common.md` `mapFormat` + rejimdə `map.root/branch/end.az` və `## map`; `parseWrapUp` artıq `map` qaytarır; xülasə ekranı, Xülasələr paneli və Köçür mətni. Mərhələ: 7 rejimdə `## stages` ("english = Ad: izah"), `_common.md` `stageFormat`; model hər cavabın sonunda `<stage n="K"/>` yazır, ekranda gizlənir (`splitStage`, `currentStage`); mövzu sətrinin altında hissəli zolaq + "Hamısı" pəncərəsi. Saxta Claude da işarə və xəritə göndərir. 65 test. `dev.html`-də 375px, açıq/tünd tema yoxlanıldı. Yayımlandı (versiya `1796713444-9ec8`).
- 2026-12-08: API sualı: Claude içində qalanda (artifact, istəsə desktop app kimi quraşdırma) API lazım deyil; müstəqil app üçün Claude API + server + giriş + öz baza lazımdır (təxmini xərc cavabda verildi). İstifadəçi hələ yol seçməyib.
- 2026-12-08: Yeni qrup **Qərar və planlama** (`decision`): Pre-mortem, Inversion, İkinci dərəcəli düşüncə, Altı papaq (yeni) + First principles (inquiry-dən köçdü). Hamısında mərhələ zolağı; ilk üçündə xəritə. Altı papaq növbə ilə (hər dövr bir papaq, 6 mərhələ). Pre-mortem Red team-dən fərqlənsin deyə Red team-in "Nə vaxt" sətri dəyişdi (kənardan hücum). Qrup adları klassik-akademik üsluba qayıtdı (istifadəçi: "daha ciddi və cəlbedici"); 5 tab 375px-də bir sıraya sığsın deyə tab boşluqları azaldıldı. 21 rejim, 65 test. Yayımlandı (versiya `1796715815-a70b`).
- 2026-12-09: **Paket 2 birləşdirildi** (`PLAN-ADDITIONS.md` 4-cü bölmə). 7 yeni rejim: Hakim (challenge), İnamı yenilə (inquiry), Çətin söhbət, Müsahibəçi, Müdafiə komissiyası (yeni `practice` = Simulyasiya və məşq), Mentor, Gələcək özün (yeni `self` = Özünüdərk və inkişaf). Əlavə olaraq istifadəçinin göndərdiyi **Amansız rəqabət** (`strategy` → bizdə `decision`; `notice.az` bundle-da var, UI hələ göstərmir). Zəncir: `src/chain.js`, `chains/chains.json` (6 zəncir), `scripts/build-chains.mjs`, `npm run build:chains`, `docs/chains.md`. Uyğunlaşdırma: 8 kart sətri ≤70 simvola qısaldıldı; baton və hesabat mətnində xülasədən `<coach>`/`<next>`/`<map>`/`<stage>` atılır (`parseWrapUp(...).body`); testlərdə sabit saylar `EXPECTED_ORDER.length`-dən hesablanır; order kateqoriyaya görə qruplaşıb (test var). 29 rejim, 7 qrup, 96 test, hər üç build yaşıl. `dev.html`-də 375px yoxlanıldı (7 tab iki sırada, Müdafiə komissiyası səsləri). Commit `ff023b8`, push edildi, GitHub təsviri 29 rejimə yeniləndi. Artifact yayımlandı (versiya `1796773697-58e1`).
- 2026-12-09: **Amansız rəqabət ayrıca bölməyə köçdü**: yeni `strategy` = **Strategiya və rəqabət** (tab "Strategiya"); "Qərar və planlama"nın tabı "Qərar" oldu. İstifadəçi: "sərt rejimdir". Yeni ümumi imkanlar (istənilən rejimdə işləyir): `notice.az` (mövzu ekranında qeyd qutusu), `noticeShort.az` (söhbətdə bir sətir), `badge.az` (kartda nişan, yoxdursa "Diqqət"), `fixed.intensity` (ton kilidlənir: engine istifadəçi tonunu nəzərə almır, ayarlarda Ton passiv + "Bu rejimdə həmişə: Sərt."). Səbəb: prompt "həmişə maksimum sərt" deyir, amma istifadəçi tonu da gedirdi (zidd göstəriş). build-modes bu sahələri yoxlayır. 96 test, 8 qrup; `dev.html`-də 375px yoxlanıldı (8 tab iki sırada). Commit `1a627c3`, push, GitHub təsviri 8 qrupa yeniləndi. Artifact yayımlandı (versiya `1796775136-aa1f`).
- 2026-12-09: **Təkliflər turu (Paket 3)**. Boşluqlar: Strategiya 1, Özünüdərk 2, Yaradıcılıq 3 rejim; formal debat rejimi yoxdur. İstifadəçi seçdi: rejimlər **Formal debat, Danışıqlar, İdeoloji Türinq testi, Etika laboratoriyası, Rəqib oyunu, Ssenari planlaması, Fermi və kalibrləmə**; funksiya **Zəncir ekranları**; interfeys **Profil ekranı, Kartda nümunə dialoq**. Seçilmədi: Retrospektiv, Səsli məşq, Öz rejimini yarat, Canlı debat otağı (`room`: ikinci şəxs ən az Contributor olmalıdır), Sevimlilər, Xəritədən davam, şəkil əlavəsi. Kod yazılmayıb.
- 2026-12-09: **Paket 3 rejimləri yazıldı** (8 rejim, 37 cəmi). İstifadəçi təsdiqlədi: təklif olunan qrup bölgüsü, Fermi və Kalibrləmə iki ayrı rejim. Formal debat (`challenge`, 5 mərhələ, xəritə; tək səs: çoxsəsli rejimdə mərhələ dəstəklənmir, ona görə AI rəqibdir və sonda hakim kimi hökm verir), Fermi təxmini və Kalibrləmə (`inquiry`), İdeoloji Türinq testi və Etika laboratoriyası (`philosophy`; Etika çoxsəsli: Moderator + 4 məktəb, xəritə), Rəqib oyunu və Ssenari planlaması (`strategy`; Ssenaridə xəritə), Danışıqlar (`practice`). Yeni ümumi mexanika **gizli qeyd**: rejimdə `secret: true` → `_common.md` `secretFormat` təlimata düşür; model ilk cavabın əvvəlində `<secret>…</secret>` yazır; `splitStage` onu ekranda gizlədir (axında bağlanmamış blok və yarımçıq `<sec` də; bitmiş mətndə `</secret>` unudulubsa ilk boş sətrə qədər); tarixçədə qalır, `trimForSend` atılan cavabdakı gizli qeydi birinci mesaja əlavə edir; xülasədə açıq mətnlə açılır (`parseWrapUp` teqi atır, məzmunu saxlayır). build-modes: `secret` boolean, çoxsəsli rejimdə qadağan, wrapUp "hidden" deməlidir. İstifadə: Danışıqlar (hədd, BATNA, maraqlar), Rəqib oyunu (rəqibin planı), Kalibrləmə (8 sualın cavab açarı). Saxta Claude gizli qeyd göndərir. İki köhnə vizual qüsur düzəldildi: mövzu sətri 2 sətirdən uzun olanda 3-cü sətir zolağın üstündə görünürdü (line-clamp + alt padding → margin), xülasə başlığında böyük rəqəm qlobal `min-width:0` ucbatından daralıb mətnin üstünə düşürdü (`.sum-head .big{flex:none}`). `.claude/launch.json`-a `app-alt` (port 8768) əlavə olundu: 8766 başqa sessiyada məşğul olanda. `claude:search` təsviri 37 rejimə yeniləndi. 106 test (yeni `tests/pack3-modes.test.mjs`). `dev.html`-də 375px yoxlanıldı: kataloq "37 rejim, 8 qrup", Danışıqlarda gizli qeyd görünmür, bərpadan sonra da görünmür, `db`-də saxlanır, xülasədə açılır; Formal debatda 5 hissəli zolaq və xəritə. Artifact yayımlandı (versiya `1796780428-ed5f`).
- 2026-12-09: **Zəncir ekranlarının UI müzakirəsi bağlandı.** Maket `design/mockups/chains-options.html` (4 sual, 11 variant, 375px-də yoxlanıldı); istifadəçi seçdi: 1A ayrı "Zəncirlər" tabı, 2C üst paneldə "2/3 Steelman" çipi + alt pəncərə, 3A keçiddə xülasəni gör və redaktə et, 4A hesabatda addım xətti. Default-lar qəbul edildi (minimum sorğu sayı kartda, yalnız irəli, "Zənciri burada bitir", bitməmiş zəncir "Söhbətlər"də, hesabat "Xülasələr"də). Qərarlar `design/decisions.md` H1–H5; `docs/chains.md` açıq suallar bölməsi qərarlarla əvəz olundu; maketdə yalnız seçilənlər qaldı. Kod yazılmayıb.

- 2026-12-09: **Zəncir ekranları quruldu** (H1–H5). Mühərrik: `summarize()`, `next(opts, { baton })` (redaktə olunmuş mətn növbəti addımlara və hesabata gedir), `setSettings()`, `completed`, hesabatda `baton`/`rounds`; 6 yeni test (112). Build `chains.json`-u və `chain.js`-i daxil edir. UI: "Zəncirlər" tabı və kartlar, zəncir mövzu ekranı, "2/3 Steelman" çipi + addımlar pəncərəsi (bitmiş addımın xülasəsi açılır), "Növbəti addım"/"Zənciri bitir", keçid ekranı (axınla xülasə → redaktə → irəliləyiş), hesabat (addım xətti, tam xülasə, Köçür, Yeni zəncir), ☰ "Zənciri burada bitir", `db`: indeks `kind: "chain"` (Söhbətlər: "Zəncir" etiketi və bərpa; Xülasələr: "Zəncirlər" bölməsi). Düzəlişlər: statistikada "nullnull" (köhnə xəta), xülasə başlığında uzun sözün bölünməsi. `dev.html`-də 375px (tünd və açıq) yoxlanıldı. Commit `71f8b92`, push. Artifact yayımlandı (versiya `1796782439-aed1`).
- 2026-12-09: Sənədlər yeni sessiya üçün yeniləndi: `docs/chains.md` (yeni API və "UI-da icra"), `docs/architecture.md` (zəncir məlumat modeli, build, ekranlar), `docs/testing.md` ("Zəncir əl sınaqları"), `CLAUDE.md`.
- 2026-12-09: **Profil və nümunə dialoq: UI müzakirəsi bağlandı.** Maket `design/mockups/profile-sample-options.html` (4 sual, 10 variant). İstifadəçi seçdi: 1A üst paneldə mərcan dairə → ayrıca Profil ekranı; 2A ballar üç ayrı kiçik xətt (son 10 xülasə + orta + fərq oxu); 3A nümunə dialoq kartda "Nümunə" düyməsi ilə açılır; əlavələrdən 4a aktivlik təqvimi (son 10 həftə) və 4c ən güclü / ən zəif bal + məşqçinin son məsləhəti. Seçilmədi: Xülasələrdə tab, başlıq zolağı, bir qrafikdə 3 xətt, qrafiksiz rəqəmlər, mövzu ekranında / alt pəncərədə nümunə, ən çox 3 rejim, bitmiş zəncirlər. Qərarlar `design/decisions.md` I1, I2 (default-lar: statistika Xülasələrdən Profilə köçür; `db` yoxdursa Profil düyməsi gizlənir). Maketdə yalnız seçilənlər qaldı. Kod yazılmayıb.
- 2026-12-09: **Kartda nümunə dialoq quruldu** (I2). Hər rejim faylında `## dialog` (3 replika: sən / ai / sən, AZ, ≤140 simvol; rejimin açılış davranışına uyğun yazıldı). Ad `sample` deyil, çünki `sample` Claude çağırışının adıdır. `build-modes`: `parseDialog`, doğrulama (məcburi, 3 sətir, sıra, uzunluq); bundle-da `dialog: [{ role, text: { az } }]`, modelə getmir. UI: kart artıq tək düymə deyil (düymə içində düymə olmaz): əsas düymə (ad, izahlar) + alt sıra ("Nümunə" düyməsi `aria-expanded`, "Başla →" toxunuş üçün, klaviaturadan gizli); açıq nümunələr tab dəyişəndə açıq qalır. `.ai` sinfi söhbət kartlarında işləndiyi üçün nümunə sətirləri `.s-ai` / `.s-u`. 115 test. `dev.html`-də 375px, açıq və tünd tema, çoxsəsli rejim (Persona debatı) yoxlanıldı. Artifact yayımlandı (versiya `1796816297-40cf`).
- 2026-12-09: **Profil ekranı quruldu** (I1). Hesab ayrıca modulda: `src/stats.js` (`computeProfile`, `heatLevel`, `SCORE_KEYS` buraya köçdü), 7 test (`tests/stats.test.mjs`); build onu `app.js`-dən əvvəl qoşur. UI: rejim seçimində mərcan dairə düyməsi (`db` yoxdursa gizli) → `#s-profile`: 3 böyük rəqəm, Ballar (üç kiçik xətt, son 5-in ortası, fərq oxu), Qruplar (8px zolaqlar), Aktivlik (10 həftə × 7 gün, rəng = gün üzrə söhbət sayı, `--heat-1..3` dataviz validatorundan keçdi), Güclü və zəif tərəf + məşqçinin son məsləhəti. İpucu siçan, toxunuş və klaviatura ilə (xəttdə ←/→, təqvimdə oxlar), `#prof-live` və gizli bal cədvəli ekran oxuyucu üçün. Xülasələr panelindən köhnə statistika bloku çıxdı (axtarış qaldı). 360px-də üst panel sığmırdı (Agora nişanı sıxılırdı): dar ekranda düymələr kiçilir. 122 test. `dev.html`-də 375 və 360px, açıq və tünd tema, boş hallar (`db` yoxdur, söhbət yoxdur, bal yoxdur) yoxlanıldı; saxta `db` əvvəlki halına qaytarıldı. Artifact yayımlandı (versiya `1796816900-fedd`; server `0.2.109` contract-ı üstün tutur, hələ `0.2.107`-dədir).

- 2026-12-09: **Qalan UI müzakirəsi bağlandı** (`PLAN-ADDITIONS.md` 10). Maket `design/mockups/simulators-options.html` (4 sual, 9 variant). İstifadəçi seçdi: 1B simulyatorlarda düymə "Rolu bitir və rəy al", xülasə başlığı "Rəy"; 2A "Məsləhət al" / "Rəy al" çipi bir toxunuşla, cavab ayrıca məşqçi kartında; 3B Müdafiə komissiyasında üzvlərin masası (sual verən vurğulanır); 4 xəbərdarlıq qeydi Hakim, Gələcək özün və Mentorda (kartda nişan yox). Seçilmədi: düymə olduğu kimi, "Qarşı tərəf · səhnə" başlığı, çip + öz sual, yalnız izah, komissiya olduğu kimi, bir dövr bir kart. Qərarlar `design/decisions.md` J1–J4. Maketdə yalnız seçilənlər qaldı. Kod yazılmayıb.

## Növbəti addım
Vəziyyət: 37 rejim, 8 qrup, 6 zəncir, kartda nümunə dialoq, Profil ekranı; Paket 3-ün seçilmiş UI-ı bitdi. 122 test. Son yayım `1796816900-fedd`. Real Claude ilə heç bir yeni hissə hələ sınanmayıb.

1. **Əl sınaqları (istifadəçi)**: Paket 2-nin 8 rejimi (`PLAN-ADDITIONS.md` 7-ci bölmə), Paket 3-ün 8 rejimi, zəncirlər və Profil (`docs/testing.md`: "Paket 3 əl sınaqları", "Zəncir əl sınaqları", "Profil əl sınağı"). Nəticə `docs/testing.md`-ə. Əsas risklər: gizli qeydli rejimlərdə model `<secret>` blokunu yazmır/bağlamır/ona sadiq qalmır; zəncirdə 2-ci addım 1-cini təkrarlayır (onda `chains/chains.json`-dakı `handoff` mətninə bax).
2. **Simulyatorlar, komissiya, qeyd: kod** (qərarlar bağlıdır: `design/decisions.md` J1–J4; maket `design/mockups/simulators-options.html`). (a) J4: 3 rejim faylına `notice.az` + `noticeShort.az` (mətnlər qərarda), kartda nişan yalnız `badge.az` olanda (default "Diqqət" götürülür). (b) J1: `practice` qrupunda düymə "Rolu bitir və rəy al", xülasə başlığı "Rəy" (zəncirdə zəncir düymələri qalır). (c) J2: rejim faylında çip mətni və tetikləyici (Çətin söhbət, Danışıqlar: `(məsləhət)`; Müsahibəçi: `(rəy)`), build yoxlasın; "Nümunə ver" əvəzinə bu çip; istifadəçi sətrində nişan, növbəti cavab məşqçi kartında. (d) J3: Müdafiə komissiyasında mövzu altında üzv masası, son sual verən vurğulanır (cavab dilindəki adlarla dözümlü uyğunlaşdırma). Test, `dev.html`-də 375px, temalar; commit, push, yayım.
3. Təklif (seçilməyib): Mentor (GROW, 4 mərhələ) və Hakim üçün mərhələ zolağı, Hakim üçün arqument xəritəsi. Daha əvvəl seçilməyənlər: Retrospektiv rejimi, səsli məşq (`dictation` + `tts`), öz rejimini yarat, canlı debat otağı (`room`), sevimlilər, xəritədən davam, şəkil əlavəsi, `.md` ixracı.

Əvvəlki sınaq siyahısı (hələ qüvvədədir): yeni **Qərar və planlama** rejimləri (Pre-mortem, Inversion, İkinci dərəcəli düşüncə, Altı papaq), kart izahları, **arqument xəritəsi** (xülasədə `<map>` düzgün gəlirmi, budaqlar dəqiqdirmi) və **mərhələ göstəricisi** (model `<stage>` işarəsini hər cavabda yazırmı, mərhələ düzgün irəliləyirmi). Problem olarsa əvvəl `modes/_common.md` (`stageFormat`, `mapFormat`) və rejimin `## stages` / `## map` hissəsinə bax. Qalan təkliflər (istifadəçi hələ seçməyib): mövzu ekranındakı izahları sadələşdirmək, səsli yazı (`dictation`). Yeniləmə: `npm run build` → `publish_files` (slug `940b32ee-def2-4540-ada1-84aaf1f2f8f2`, `base_version` get_artifact-dan).

## Diqqət nöqtələri (işləyərkən yadda saxla)
- İstifadəçi Azərbaycan dilində yazır; cavabları da Azərbaycan dilində ver.
- Uzun mətn yazdırmaq əvəzinə seçimli suallar və vizual nümunələr ver.
- `sample` yaddaşsızdır: hər çağırışda təlimat + tarixçə göndərilir (`src/engine.js` bunu edir, təkrar yazma).
- İlk `sample` çağırışı istifadəçidən icazə istəyir: düymə klikində çağır. `null` qayıdırsa AI funksiyalarını gizlət.
- Rejim davranışı problemi varsa əvvəl `modes/<id>.md`-dəki `prompt` və `checks`-ə bax, koda yox.
- Hər `sample` çağırışı istifadəçinin Claude limitindən çıxır: cavabları qısa saxla, lazımsız çağırış etmə.

## Yeni çatı necə başlatmaq
Claude Code-da bu qovluğu aç və yaz: `PLAN.md-ni oxu və Növbəti addımdan davam et.`
