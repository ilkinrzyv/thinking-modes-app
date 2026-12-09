# Zəncirlər (chains)

Zəncir bir neçə rejimin ardıcıl işləməsidir. Məsələn: Sokratik → Steelman → Red team. İstifadəçi bir mövzu yazır, hər addımda başqa rejim onu işləyir, addımlar arasında yalnız **xülasə** ötürülür.

Kod: `src/chain.js`. Məlumat: `chains/chains.json`. Build: `npm run build:chains`. Testlər: `tests/chain.test.mjs`.

## Əsas qərarlar

- Hər addım adi sessiyadır (`createSession`). Zəncir yeni söhbət növü deyil, sessiyaların idarəçisidir.
- Addımlar arasında **baton** ötürülür: əvvəlki addımın `wrapUp` xülasəsi. Bütün söhbət tarixçəsi ötürülmür (token və qarışıqlıq).
- Keçid pulsuz deyil: hər `next()` bir əlavə sorğu (xülasə) və növbəti addımın ilk cavabını işlədir. Minimum sorğu sayı `chainCostFloor(chain)` = 2 × addım sayı (istifadəçi dövrləri çıxmaqla). Bu, istifadəçinin Claude limitindən gedir; UI bunu göstərməlidir.
- Zəncirdə rejimlər təkrarlanmır (ən çox 6 addım, ən az 2).
- Xəta olarsa vəziyyət dəyişmir (`engine.js` qaydası ilə eyni).

## chains.json sxemi

```json
{
  "version": 1,
  "chains": [{
    "id": "idea-chain",
    "name": { "az": "İdeyanı sına", "en": "Test an Idea" },
    "tagline": { "az": "…" },
    "when": { "az": "…" },
    "gain": { "az": "…" },
    "inputLabel": { "az": "İdeya və ya inam" },
    "inputPlaceholder": { "az": "…" },
    "example": { "az": "≤120 simvol" },
    "steps": [
      { "mode": "socratic", "label": { "az": "≤30 simvol" }, "hint": { "az": "≤100 simvol" } },
      { "mode": "steelman", "label": { "az": "…" }, "hint": { "az": "…" },
        "handoff": "İngiliscə, 40-600 simvol. 2-ci addımdan başlayaraq məcburidir." }
    ]
  }]
}
```

Doğrulama (`validateChains`): id formatı və təkrarı, bütün mətn sahələri, rejimin bundle-da olması, rejim təkrarı, addım sayı, `label`/`hint` uzunluğu, ilk addımda `handoff` olmaması, sonrakılarda olması.

## Baton necə yığılır

`buildStepTopic` növbəti addımın `topic` mətnini belə düzür:

```
This session is one step in a chain of modes. The earlier steps are finished; do not repeat them.

ORIGINAL TOPIC:
<istifadəçinin ilkin mövzusu (ən çox 2000 simvol)>

PREVIOUS STEPS (summaries written for the person's notes):
[Step 1: Socratic]
<köhnə xülasə, ən çox 500 simvol>
[Step 2: Steelman]
<ən yeni xülasə, qalan yer>

WHAT TO DO IN THIS STEP:
<chains.json-dakı handoff>
```

- Ümumi uzunluq `maxTopicChars`-dan (6000) keçmir. Ən yeni xülasə üstünlük alır, köhnələr büdcənin 40%-ni keçmir və `…` ilə kəsilir.
- Mövzu rejimin öz promptu ilə birlikdə işləyir; handoff rejimə nəyi götürüb nəyi etməli olduğunu deyir.
- Xülasənin dili cavab dilidir (default Azərbaycan dili); handoff həmişə ingiliscədir.

## API

| Funksiya | Nə edir |
|---|---|
| `validateChains(bundle, data)` | xətaların siyahısı (boşdursa düzgün) |
| `getChain(data, id)`, `listChains(data)` | zəncirin tapılması |
| `chainCostFloor(chain)` | minimum sorğu sayı (UI xəbərdarlığı üçün) |
| `buildStepTopic({ originalTopic, batons, handoff, maxChars })` | növbəti addımın mövzu mətni |
| `createChainRun({ bundle, chain, topic, settings, sample })` | icra obyekti |
| `restoreChainRun({ bundle, chains, sample, data })` | `serialize()` nəticəsindən bərpa |

İcra obyektinin metodları:

| Üzv | Qeyd |
|---|---|
| `start(callOpts)` | 1-ci addımın ilk cavabı |
| `send(text, callOpts)`, `regenerate()`, `undo()` | cari addımın sessiyasına yönləndirilir; xülasəni köhnəldir |
| `summarize(callOpts)` | cari addımın xülasəsi (lazım olarsa 1 sorğu), addım dəyişmir → `{ summary, baton }`. Keçid ekranı üçün |
| `next(callOpts, { baton })` | xülasə (lazım olarsa) + növbəti addımın ilk cavabı. `baton`: istifadəçinin redaktə etdiyi mətn (boşdursa xülasənin əsas mətni; ən çox `CHAIN_LIMITS.batonMax` = 4000 simvol). Redaktə olunmuş mətn sonrakı bütün addımlara və hesabata gedir |
| `finish(callOpts)` | cari addımın xülasəsi (lazım olarsa) və zənciri bağlayır; istənilən addımda işləyir ("Zənciri burada bitir") |
| `setSettings(patch)` | ayar cari addıma və sonrakı addımlara keçir; səhv dəyər olarsa heç nə dəyişmir |
| `report()` | `{ chainId, topic, steps: [{ index, modeId, label, summary, baton, rounds, stale }], text, finished }`, əlavə sorğu yoxdur. `summary` orijinal xülasədir, `baton` redaktə olunmuş mətn və ya `null`; `text`-də baton üstündür |
| `completed` | bitmiş addımlar: `[{ index, modeId, label, summary, baton, text }]` (`text` = baton və ya xülasənin əsas mətni) |
| `serialize()` | db üçün sadə obyekt; `completed[]` içində `baton` və `rounds` saxlanır |
| `stepIndex`, `step`, `session`, `status`, `canNext`, `isLast`, `finished`, `busy`, `summaryFresh`, `settings` | UI üçün vəziyyət |

`callOpts` birbaşa `sample`-a keçir (`onText`, `signal`). UI keçidi iki çağırışla edir: `summarize()` → istifadəçi mətni redaktə edir → `next(callOpts, { baton })`. Tək `next()` (redaktəsiz) də işləyir.

### Xəta və təkrar cəhd

- `next()` iki mərhələlidir: 1) cari addımın xülasəsi, 2) növbəti addımın başlanğıcı. 2-ci mərhələ uğursuz olarsa, cari addım və onun xülasəsi qalır (`summaryFresh === true`). Təkrar `next()` xülasəni **yenidən istəmir**.
- Xülasədən sonra istifadəçi yeni mesaj göndərərsə (və ya `regenerate`/`undo`), `summaryFresh` false olur və növbəti `summarize()`/`next()` xülasəni yenidən yazdırır. UI bu halda keçid ekranını yeni xülasə ilə açır (əvvəlki redaktə itir).
- `summarize()` uğursuz olarsa vəziyyət dəyişmir.
- `finish()` təkrar çağırılarsa əlavə sorğu göndərmir.
- Kodlar: `not_started`, `already_started`, `finished`, `no_next_step`, `busy`, `bad_chain`, `unknown_chain`, `empty_topic`, `topic_too_long`, `no_sample`. Sample xətaları `classifyError` ilə təsnif olunur.

## Mövcud zəncirlər

| id | Addımlar | Nə vaxt |
|---|---|---|
| `idea-chain` İdeyanı sına | Sokratik → Steelman → Red team | yeni ideya və ya inam |
| `belief-test` İnamı sına | Sokratik → Şeytanın vəkili → İnamı yenilə | güclü inamın əsaslı olub-olmadığını bilmək |
| `decision-chain` Qərar zənciri | Panel → Gələcək özün → Mentor | mühüm qərar və tarixli ilk addım |
| `defense-prep` Müdafiəyə hazırlıq | Feynman → Çarpaz sorğu → Müdafiə komissiyası | dissertasiya, layihə, təklif |
| `interview-prep` Müsahibəyə hazırlıq | Teach-back → Müsahibəçi → Mentor | iş müsahibəsi |
| `hard-talk-prep` Çətin söhbətə hazırlıq | Mentor → Çətin söhbət | çətin söhbətdən əvvəl |

Rejim id-ləri `modes/`-dakı fayl adları ilə eynidir. Rejim adı dəyişdirilərsə, `chains.json` da yenilənməlidir; `npm run build:chains` səhvi tutur.

## Yeni zəncir yazmaq

1. Hansı rejimin nəticəsi növbəti rejimə lazımdır? Xülasə həmin nəticəni daşıyırmı (rejimin `wrapUp` bölməsinə bax)?
2. `handoff` ingiliscə, bir-iki cümlə: əvvəlki addımdan nəyi götürmək və bu addımda nə etmək. Rejimin öz qaydalarını təkrarlama.
3. Xülasədə olmayan şeyə istinad etmə (məsələn "istifadəçinin söylədiyi rəqəm", əgər rejim wrapUp-da rəqəm yazmırsa).
4. `npm run build:chains` və `npm test`.
5. Əl ilə sına: addımları sonuna qədər keç, 2-ci addımın ilk cavabının əvvəlki işi təkrarlamadığına bax.

## UI qərarları (2026-12-09)

Açıq suallar bağlandı, qərarlar `design/decisions.md` H1–H5-dədir, maket `design/mockups/chains-options.html`:
- Giriş: qrup tablarının sonunda ayrıca "Zəncirlər" tabı (H1).
- Addım göstəricisi: üst paneldə "2/3 Steelman" çipi, toxunanda bütün addımlar (H2). Hər addım ayrı söhbətdir.
- Keçid: xülasə göstərilir və redaktə oluna bilər, sonra "Davam et" (H3). Mühərrikdə `summarize()` + `next(callOpts, { baton })`.
- Hesabat: addım xətti, hər addım qısa, "tam xülasə" açılır (H4).
- Yalnız irəli; "Zənciri burada bitir"; minimum sorğu sayı kartda və mövzu ekranında; bitməmiş zəncir "Söhbətlər"də (H5).

## UI-da icra (2026-12-09, `src/ui/app.js`)

- Build `chains/chains.json`-u doğrulayıb səhifəyə `<script type="application/json" id="chains">` kimi yazır; `src/chain.js` skriptə birləşir (`scripts/build-app.mjs`).
- Vəziyyət: `state.chain` = `createChainRun` nəticəsi; `state.session` həmişə cari addımın sessiyasıdır (zəncir başlamamışdırsa `null`, ekran ilk addımın rejimini göstərir: `viewMode()`). Söhbət ekranında mövzu sətri addımın daxili mövzusu deyil, ilkin mövzudur (`run.topic`).
- `runCall` əlavə növləri: `prep` (`summarize` → keçid ekranı `s-handoff`), `next` (arg = redaktə olunmuş mətn; uğurda söhbətə qayıdır), `finish` (hesabat ekranı `s-report`). `send`/`regen`/`undo`/`setSettings` zəncir obyekti üzərindən gedir ki, `summaryFresh` düzgün qalsın.
- "Növbəti addım" (`onWrap`): xülasə artıq təzədirsə sorğu göndərmədən keçid ekranını açır. Redaktə sahəsində `**qalın**` işarələri təmizlənmiş mətn olur (`plainBody`).
- Yaddaş (`persistChain`): eyni kolleksiyalar; indeksdə `kind: "chain"`, `chainId`, `category: "chain"`, `step`, `steps`, `rounds` (cəmi), `summary` (bitəndə `report().text`, yoxsa `null`), `report` (bitəndə `[{ label, modeId, rounds, text≤1500 }]`). Mətn sənədi: `serialize()`, hər addımın `data`-sı `compactData` ilə; 200k-dan uzundursa əvvəl bitmiş addımların mesajları, sonra cari addımın köhnə dövrləri atılır. Bərpa: `restoreChainRun` (yığcam formanı `restoreSession` tanıyır).
- `claude.hot.snapshot` zənciri də saxlayır (`chain`, `chainDbId`, `handoffDraft`, `chainPick`).
- Saxta Claude (`dev.html`) zəncir axınının hamısını keçir; real Claude ilə sınaq `docs/testing.md`-dədir.
