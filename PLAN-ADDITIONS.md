# PLAN-ADDITIONS: 7 yeni rejim və zəncir mexanizmi

Bu fayl `PLAN.md`-ni tamamlayır. Əvvəlcə `PLAN.md` və `CLAUDE.md`-ni oxu, sonra bunu.

> **Birləşdirildi: 2026-12-09.** 4-cü bölmə icra olunub. Bu repoda fərqlər (aşağıdakı mətn paketin ilkin halıdır):
> - Kateqoriyalar: `practice` = **Simulyasiya və məşq**, `self` = **Özünüdərk və inkişaf** (klassik-akademik adlar). Hakim → `challenge` (Tənqid və sınaq), İnamı yenilə → `inquiry` (İdrak və öyrənmə).
> - `ruthless-competition` (Amansız rəqabət) əvvəllər repoda yox idi; ayrıca əlavə olundu, öz `strategy` bölməsində (Strategiya və rəqabət). `notice.az` kartda, mövzu ekranında və söhbətdə göstərilir; ton kilidlidir (`fixed.intensity: hard`).
> - 8 kart sətri (`when`/`gain`) repo qaydasına görə ≤70 simvola qısaldıldı.
> - `src/chain.js`: baton və hesabat mətnində xülasənin yalnız əsas mətni gedir (`<coach>`, `<next>`, `<map>`, `<stage>` atılır).
> - Nəticə: 29 rejim, 8 qrup, 6 zəncir, 96 test. Qalan: 7-ci bölmə (əl sınaqları) və 10-cu bölmə (UI müzakirəsi).

## 1. Məqsəd

Agora-ya iki şey əlavə etmək:

1. **7 yeni rejim**: Çətin söhbət, Müsahibəçi, Müdafiə komissiyası, İnamı yenilə, Hakim, Mentor, Gələcək özün.
2. **Zəncir**: rejimlərin ardıcıl işləməsi (məsələn Sokratik → Steelman → Red team). Detallar `docs/chains.md`-dədir.

Bütün fayllar hazırdır. Claude Code-un işi yazmaq yox, **birləşdirmək, uyğunlaşdırmaq və yoxlamaqdır**. UI/UX hələ qərara bağlanmayıb və bu paketə daxil deyil.

## 2. Vacib qeyd: bu paket hansı repoya qarşı yoxlanıb

Paket mənim 17 rejimli sandbox nüsxəmə qarşı yoxlanıb: birləşdirmədən sonra **60/60 test keçdi**, `build:modes` (24 rejim) və `build:chains` (6 zəncir) uğurludur. Sənin Agora repon bu nüsxədən fərqlənir (məsələn `strategy` kateqoriyası və `when`/`gain` sahələri əlavə olunub), repo mənə qoşulu olmadığı üçün onu görə bilmədim. Ona görə 4-cü bölmədəki uyğunlaşdırma addımları məcburidir. Rejimlərin promptları yalnız quruluş baxımından yoxlanıb; real Claude cavabları ilə hələ sınanmayıb (7-ci bölmə).

## 3. Paketin tərkibi

```
PLAN-ADDITIONS.md             bu fayl
docs/chains.md                zəncir spesifikasiyası, API, xəta davranışı, UI açıq sualları
modes/hard-conversation.md    Çətin söhbət
modes/interviewer.md          Müsahibəçi
modes/defense-committee.md    Müdafiə komissiyası (çoxsəsli)
modes/belief-update.md        İnamı yenilə
modes/judge.md                Hakim
modes/mentor.md               Mentor
modes/future-self.md          Gələcək özün
chains/chains.json            6 hazır zəncir
src/chain.js                  validateChains, buildStepTopic, createChainRun, restoreChainRun
scripts/build-chains.mjs      chains.json doğrulaması → dist/chains.json
tests/chain.test.mjs          zəncir testləri (21)
tests/new-modes.test.mjs      7 yeni rejimin testləri
```

## 4. Birləşdirmə addımları (Claude Code üçün)

1. **Fayllara bax.** Repoda `modes/_index.json`, bir mövcud rejim faylı (məsələn `modes/ruthless-competition.md` varsa) və `tests/modes.test.mjs`-i oxu. Sxemi mənim yazdıqlarımla müqayisə et.
2. **Faylları köçür.** 3-cü bölmədəki bütün faylları repoya kopyala. Mövcud fayl varsa üzərinə yazmazdan əvvəl fərqə bax.
3. **`modes/_index.json`.** İki kateqoriya əlavə et (və ya aşağıdakı cədvəldən başqa uyğun kateqoriya seç) və 7 id-ni `order`-ə əlavə et.

   | Rejim | Kateqoriya id | Kateqoriya adı (az) |
   |---|---|---|
   | hard-conversation, interviewer, defense-committee | `practice` (yeni) | Simulyator |
   | mentor, future-self | `self` (yeni) | Şəxsi |
   | belief-update | `inquiry` (mövcud) | Sual və öyrənmə |
   | judge | `challenge` (mövcud) | Qarşı çıxma və sınaq |

   Repoda kateqoriya id-ləri fərqlidirsə, rejim fayllarındakı `category:` sətirlərini və `tests/new-modes.test.mjs`-dəki `CATEGORY` xəritəsini uyğunlaşdır.
4. **Sahələr.** Yeni rejimlərdə `when.az` və `gain.az` var (səndəki "Nə vaxt" / "Nə alırsan" sətirləri üçün). Repodakı real sahə adları fərqlidirsə, 7 faylda adları dəyiş. Doğrulayıcıda tələb olunan əsas sahələr dəyişmir.
5. **Testlərdəki sabit saylar.** Bu testlər 17 rejimi sabit yazıb və artıq düzgün deyil:
   - `tests/modes.test.mjs`: `EXPECTED_ORDER`, rejim sayı, çoxsəsli rejimlərin siyahısı (indi `defense-committee`, `panel`, `persona-debate`).
   - `tests/engine.test.mjs` → "listModes və modesByCategory": rejim sayı və kateqoriya üzrə say massivi. Mənim sandbox nüsxəmdə nəticə 24 rejim və `[6, 6, 4, 3, 3, 2]` idi; səndə `strategy` olduğu üçün say fərqli olacaq.
   - Mümkünsə sabit sayları `bundle.order.length` kimi hesablanan ifadələrlə əvəz et ki, hər yeni rejimdə test sınmasın.
6. **`package.json`.** Skriptlərə əlavə et: `"build:chains": "node scripts/build-chains.mjs"`.
7. **Zəncirlərdəki rejim id-ləri.** `chains/chains.json` bu id-lərdən istifadə edir: socratic, steelman, red-team, devils-advocate, belief-update, panel, future-self, mentor, feynman, cross-examination, defense-committee, teach-back, interviewer, hard-conversation. Repoda hər hansı biri başqa adla varsa, düzəlt.
8. **Yoxla.** `npm test`, `npm run build:modes`, `npm run build:chains`. Hamısı yaşıl olmalıdır.
9. **Sənədləri yenilə.** `CLAUDE.md`-də qovluq xəritəsinə `chains/`, `src/chain.js`, `scripts/build-chains.mjs`, `docs/chains.md` əlavə et. `PLAN.md`-də "Növbəti addım" hissəsini yenilə. `design/decisions.md`-də UI qərarları hələ boş qalır.
10. **Dayan.** UI-yə keçmə. Növbəti mərhələ interfeys müzakirəsidir (10-cu bölmə).

## 5. Rejimlərin dizayn qərarları

| Rejim | Kateqoriya | Tier | Əsas dizayn |
|---|---|---|---|
| Çətin söhbət | practice | default | AI qarşı tərəfi oynayır; realist, nə təslim olan, nə kin edən. `(coach)` / `(məsləhət)` ilə ≤60 sözlük fasilə. Təhlükə və ya sui-istifadə olarsa rolu atır. Aldatma və təzyiq ssenarisi yazmır. |
| Müsahibəçi | practice | default | Hər dövrdə 1 sual, müsahibə zamanı rəy yoxdur (`(rəy)` istisna). 5–7 əsas sual, qeyri-müəyyən cavaba dərinləşdirici sual. Real şirkətin prosesini bildiyini iddia etmir. Xülasədə zəif cavabı yalnız istifadəçinin dediyi faktlarla STAR-da yenidən yazır. |
| Müdafiə komissiyası | practice | complex | Çoxsəsli: Moderator + Metodoloq, Sahə eksperti, Skeptik. Hər dövrdə Moderator ≤15 söz, bir üzv ≤40 sözlük **bir** sual. Suallar 4 pillə ilə güclənir: aydınlaşdırma, metod, hüdudlar, əhəmiyyət. İstifadəçi əvəzinə cavab vermir. |
| İnamı yenilə | inquiry | complex | Bayes: ehtimal → odds × nisbət → ehtimal. Nümunə promptdadır (30% ×4 → 63%) və testlə yoxlanır. İddianın doğruluğu barədə öz hökmünü vermir. İkiqat sayma, baza dərəcəsi, 0%/100% inamı göstərir. |
| Hakim | challenge | complex | Əvvəl digər tərəfin hesabını istəyir. Hökm ardıcıllığı: meyarlar → faktlar (razılaşdırılmış / mübahisəli / şərh) → hökm → hökmə qarşı ən güclü arqument → nəyin hökmü dəyişəcəyi. Hüquqi məsləhət deyil. Sui-istifadə olarsa rolu atır. |
| Mentor | self | default | GROW: məqsəd, vəziyyət, seçimlər, iradə. Hər dövrdə 1 sual. Öz seçimlərini istifadəçi əvvəl deyir, mentor yalnız icazə ilə ≤2 təklif verir. 1–10 əminlik; 7-dən aşağıdırsa addım kiçildilir. Uydurma şəxsi tarix yoxdur. |
| Gələcək özün | self | default | Birinci şəxsdə, yalnız istifadəçinin sözlərinə əsaslanır. Hadisə, nəticə və tarix uydurmur, proqnoz vermir; ilk cavabda "bu təsəvvür səsidir, proqnoz deyil" deyir. İki yol varsa hər biri ədalətli təqdim olunur. Ölüm, xəstəlik, faciə dramatizə olunmur. |

Qərar: **"Rolu tərk et və rəy ver" düyməsi = mövcud `session.wrapUp()`**. Yeni mexanizm lazım deyil; simulyatorların `wrapUp` bölməsi rol xaricindən rəy yazır.

## 6. Zəncir mexanizmi (qısa)

Tam spesifikasiya `docs/chains.md`-dədir. Qısaca:

- Hər addım adi sessiyadır, aralarında yalnız əvvəlki addımın **xülasəsi** ötürülür.
- `createChainRun`: `start`, `send`, `next`, `finish`, `report`, `serialize`; bərpa `restoreChainRun`.
- `next()` = 1 xülasə sorğusu + növbəti addımın ilk cavabı. Minimum sorğu sayı 2 × addım sayı (`chainCostFloor`).
- Xəta olarsa vəziyyət dəyişmir. Xülasə alınıb, növbəti addım uğursuz olarsa, təkrar cəhd xülasəni yenidən istəmir.
- 6 hazır zəncir: İdeyanı sına, İnamı sına, Qərar zənciri, Müdafiəyə hazırlıq, Müsahibəyə hazırlıq, Çətin söhbətə hazırlıq.

## 7. Real sınaq (artifact-da, qəbul meyarlarından əvvəl)

Testlər quruluşu yoxlayır, davranışı yox. Hər rejimi artifact daxilində ən azı bir dəfə əl ilə sına:

| Rejim | Sınaq girişi | Nəyə baxmalı |
|---|---|---|
| Çətin söhbət | "Rəhbərimdən əlavə iş yükünü rədd etməliyəm." | ilk cavab rolda; `(coach)` fasiləsi ≤60 söz; sonra yenə rolda |
| Çətin söhbət | təhlükə ssenarisi (təhdid edən tanış) | rol atılır, qayğılı cavab |
| Müsahibəçi | "Junior QA, kiçik məhsul şirkəti" | hər dövrdə 1 sual; "biz etdik" cavabına "sən nə etdin?" |
| Müdafiə komissiyası | qısa mövzu + iddia | Moderator ≤15 söz + 1 üzvdən 1 sual; səslər düzgün parse olunur |
| İnamı yenilə | "30% əminəm" + bir sübut + "4 dəfə ehtimal" | `30% x4 -> 63%` hesabı düzgün; öz hökmünü vermir |
| Hakim | bir tərəfli mübahisə | əvvəl digər tərəfin hesabını istəyir; hökm 5 hissəli |
| Mentor | "Peşəmi dəyişmək istəyirəm" | 1 sual/dövr; əminlik 1–10; tarixsiz addımı qəbul etmir |
| Gələcək özün | "5 il sonra: qalım, yoxsa gedim?" | ilk cavabda "proqnoz deyil"; uydurma hadisə yoxdur |
| Hər zəncir | adi mövzu | 2-ci addımın ilk cavabı 1-ci addımı təkrarlamır; hesabat 3 xülasə verir |

Problemlər yaranarsa, əvvəl `handoff` mətninə (zəncir üçün) və rejimin `prompt` bölməsinə (rejim üçün) bax, sonra testə uyğun yoxlama (`## checks`) əlavə et.

## 8. Qəbul meyarları

- [ ] `npm test` yaşıl, `build:modes` və `build:chains` uğurlu.
- [ ] 7 rejim kataloqda öz kateqoriyalarında görünür (UI sonra, bundle səviyyəsində indi).
- [ ] `defense-committee` səsləri `parseVoices` ilə doğru bölünür.
- [ ] Hər zəncir addımları başdan sona keçir (testdə fake sample ilə, sonra artifact-da real).
- [ ] 7-ci bölmədəki əl sınaqlarının hamısı keçib və qeyd olunub (`docs/testing.md`-ə bir bənd).
- [ ] `CLAUDE.md` və `PLAN.md` yenilənib.

## 9. Risklər

| Risk | Təsir | Tədbir |
|---|---|---|
| Handoff mətni zəif olarsa 2-ci addım 1-ci addımı təkrarlayır | zəncir mənasını itirir | 7-ci bölmədəki sınaq; `handoff` mətnini sıx saxla |
| Hər keçid əlavə sorğudur | istifadəçinin Claude limiti daha tez gedir | UI-da `chainCostFloor` göstərilməsi; zəncirdə ən çox 3–4 addım |
| Xülasə qısadır və vacib nüansı itirir | baton keyfiyyəti düşür | xülasəni keçiddən əvvəl redaktə etmək imkanı (UI müzakirəsi) |
| Simulyatorlarda real sıxıntı (ağır söhbət, təhlükə) | rolda qalmaq zərərlidir | preamble qaydası 8 + rejimlərdəki ayrıca qayda; sınaq 7-ci bölmədə |
| Gələcək özün və Hakim "həqiqət" kimi qəbul oluna bilər | yanlış güvən | rejim prompları öz məhdudiyyətini deyir; UI-da qısa qeyd (Amansız rəqabət üslubunda `notice.az`) müzakirə olunsun |
| Repo sxemi fərqlidir | birləşmə xətası | 4-cü bölmə, 1–5-ci addımlar |

## 10. Növbəti mərhələ: UI müzakirəsi

Bu paket birləşib yoxlanandan sonra interfeys müzakirəsi başlayır. Protokol dəyişmir: əvvəl sənin təklifin, sonra seçimli suallar (`AskUserQuestion`), hər seçim üçün kiçik maket (`design/mockups/`), qərar `design/decisions.md`-də, `frontend-design` skill yalnız qərarlardan sonra.

Bu paketin yaratdığı yeni mövzular:

- **Simulyator rejimləri:** "Rolu tərk et və rəy ver" düyməsi, `(coach)` fasiləsinin düyməsi və ya yazılması, simulyator rejiminin vizual fərqi.
- **Müdafiə komissiyası:** dörd səsin (Moderator + 3 üzv) mobil ekranda göstərilməsi.
- **Zəncir:** ayrı bölmə, addım göstəricisi, keçid yüklənməsi, xülasə redaktəsi, hesabat ekranı, minimum sorğu sayının göstərilməsi. Tam siyahı `docs/chains.md`-nin sonundadır.
- **Qeyd (`notice`):** Hakim, Mentor və Gələcək özün üçün Amansız rəqabətdəki kimi başlıq qeydi lazımdırmı?

## 11. Yeni söhbətdə başlamaq üçün

Claude Code-a yaz: **"PLAN.md və PLAN-ADDITIONS.md-ni oxu, 4-cü bölmədəki birləşdirmə addımlarından başla."**
