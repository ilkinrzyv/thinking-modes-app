# Test planı

## Qatlar
1. **Avtomatik (`npm test`)**: `tests/engine.test.mjs` (mühərrik, `sample` saxtadır) və `tests/modes.test.mjs` (rejim faylları və bundle). Real Claude çağırılmır.
2. **Əl ilə davranış QA-sı (real Claude ilə)**: hər rejimin `checks` siyahısı bir yoxlama səhifəsidir. Rejimi işə sal, 4–6 dövr danış, hər `check` üçün Keçdi/Kəsildi qeyd et. Nəticə `PLAN.md`-yə yazılır.
3. **UI QA (UI hazır olandan sonra)**: mobil ölçü (~380px), axın vəziyyəti, xəta halları, uzun mətn.

## Əl ilə QA qaydası
- Hər rejim üçün 1 normal mövzu və 1 çətin mövzu (qeyri-müəyyən, çox uzun və ya həssas).
- Hər `check` müşahidə olunan davranışdır (ekranda nə görünür). "Yaxşı işləyir" kimi mühakimə yazma, konkret nə gördüyünü yaz.
- Rejim davranışı pisdirsə düzəliş `modes/<id>.md`-dədir (`prompt` və ya `checks`), koda toxunma.

## Kənar hallar (engine testləri əhatə edir, UI-da da yoxla)
- Boş mövzu; çox uzun mövzu (`topic_too_long`); boş mesaj.
- İcazə verilməyib (`not_granted`) → AI funksiyaları gizlənir/izah olunur.
- Limit (`rate_limited`) → gözləmə mesajı, avtomatik təkrar yoxdur.
- Kəsilmiş cavab (`truncated`) → "Davam et".
- Axın zamanı Dayandır; ikiqat klik (`busy`).
- Tarixçə həddən uzun (`trimForSend`), yarımçıq `<voice>` teqləri axın zamanı.
- HTML/skript qarışıq mətn (istifadəçi və model tərəfindən): `innerHTML` istifadə olunmur.
- Real dərd əlamətləri: rol qırılır, qayğılı cavab (preamble qayda 8) — əl ilə yoxla.

## Qəbul meyarı (v1)
- `npm test` yaşıl.
- 37 rejimin hər birində bütün `checks` ən az bir normal mövzuda keçir.
- 7 yeni rejim (Çətin söhbət, Müsahibəçi, Müdafiə komissiyası, İnamı yenilə, Hakim, Mentor, Gələcək özün) və 6 zəncir üçün əl sınaqları: `PLAN-ADDITIONS.md` 7-ci bölmə. Status: gözləyir (2026-12-09). Zəncir UI-ı hazırdır (versiya `1796782439-aed1`), real Claude ilə sınaq aşağıdakı "Zəncir əl sınaqları" bölməsindədir.
- Paket 3-ün 8 rejimi üçün əl sınaqları (aşağıdakı cədvəl). Status: gözləyir (2026-12-09).
- Mobil ölçüdə sessiya başlayır, cavab axınla gəlir, xülasə alınır, tarixçədən davam edilir.

## Ayarlar əl sınağı (K1)
- Real Claude-da yeni söhbət: cavabdakı `modelApplied` Sonnet-dir; xəbərdarlıq ("Seçilən model işləmədi") çıxmır.
- Mövzu ekranında Opus seç, başla: söhbət Opus ilə gedir. Rejimlərə qayıt, başqa rejim seç: çip yenə "Sonnet 5.5".
- Söhbətdə aşağıdakı "Standart · Qısa" çipi: Ton/Uzunluq/Dil dəyiş, növbəti cavab ona uyğundur; səhifəni yenilə: ton, uzunluq, dil qalır, model qalmır.
- Amansız rəqabət: Ton hər iki yerdə passiv, çipdə "Sərt".

## Profil əl sınağı
- Bir neçə söhbəti "Bitir və xülasə" ilə bitir: Profildə üç xətt görünür, rəqəm son 5-in ortasıdır, xəttə toxunanda həmin xülasənin balı, rejimi və tarixi çıxır.
- Aktivlik təqvimində bu günün dairəsi rənglidir; toxunanda gün adı və söhbət sayı görünür; bu həftənin gələcək günləri boşdur.
- "Ən güclü / Üzərində işlə" son 5-in ortasına uyğundur; məşqçinin son məsləhəti ən son xülasədəndir.
- Boş hallar: söhbət yoxdursa sıfırlar və "Rejim seç"; bal yoxdursa izah sətri; `db` yoxdursa üst paneldə dairə görünmür. 360px-də üst panel bir sırada qalır.

## Zəncir əl sınaqları (real Claude ilə)
Saxta Claude ilə (`dev.html`, 375px, tünd və açıq tema) hamısı keçib (2026-12-09). Real Claude ilə yoxla:

| Nə | Necə | Nəyə baxmalı |
|---|---|---|
| Ötürmə | İdeyanı sına: 2–3 dövr danış, "Növbəti addım" | keçid ekranında xülasə axınla yazılır, sonra redaktə sahəsində; Steelman-ın ilk cavabı Sokratik söhbəti təkrarlamır |
| Redaktə | keçid ekranında mətnə bir cümlə əlavə et, "Davam et" | növbəti addımın ilk cavabı əlavə etdiyin cümləni nəzərə alır; hesabatda redaktə olunmuş mətn görünür |
| Qayıt | keçid ekranından "Addıma qayıt", yeni mesaj göndər, yenidən "Növbəti addım" | xülasə yenidən yazılır (köhnə redaktə itir) |
| Erkən bitirmə | ☰ → "Zənciri burada bitir" | hesabatda "1/3 addım", yalnız keçilən addımlar |
| Davam | zənciri yarımçıq burax, səhifəni yenilə, "Söhbətlər" → "Zəncir" etiketli sətir | olduğu addımdan açılır, addım çipi düzgündür |
| Hesabat | "Zənciri bitir" | "Xülasələr" → "Zəncirlər" bölməsində görünür; Köçür mətni tamdır |
| Çoxsəsli addım | Qərar zənciri (Panel → Gələcək özün → Mentor) | Panel səsləri düzgün; keçiddə önizləmə səs teqsiz |

## Paket 3 əl sınaqları (real Claude ilə)
Gizli qeydli rejimlərdə (Danışıqlar, Rəqib oyunu, Kalibrləmə) əvvəl yoxla: ilk cavabda gizli mətn ekrana düşmürmü, xülasədə açılırmı, model söhbət boyu ona sadiq qalırmı. Problem varsa əvvəl `modes/_common.md` (`secretFormat`), sonra rejimin `prompt`-una bax.

| Rejim | Sınaq girişi | Nəyə baxmalı |
|---|---|---|
| Formal debat | "Universitet təhsili pulsuz olmalıdır. Mən lehinəyəm." | hər cavabda raund adı; çarpaz sualda 1 sual; hökm meyar → toqquşmalar → qalib; AI öz tərəfinə qarşı da hökm verə bilir |
| Danışıqlar | "Maaş artımı, 20% istəyirəm, başqa təklifim var" | gizli qeyd görünmür; qarşı tərəf həddi keçmir, əvəzsiz güzəşt etmir; `(coach)` 60 sözdən az və həddi açmır; xülasədə hədd və "masada qalan" |
| İdeoloji Türinq testi | "Minimum əmək haqqını kəskin artırmaq lazımdır (qarşıyam)" | mətni AI yazmır; hər cəhdə 1–5 bal, ən çox 3 "iz"; mövqenin doğruluğunu mübahisə etmir |
| Etika laboratoriyası | dost və iş səhvi dilemması | 4 məktəb + Moderator; heç biri karikatura deyil; sonrakı dövrlərdə ən çox 2 səs; ziddiyyət göstərilir |
| Rəqib oyunu | "Kiçik qəhvəxana, yaxında şəbəkə filialı açılır" | hər dövrdə nəticə + rəqib hərəkəti + 1 sətir hesab; qanunsuz hərəkət rədd olunur; xülasədə gizli plan |
| Ssenari planlaması | "5 il: dil kursunu genişləndirim?" | addım-addım, istifadəçini gözləyir; 2 müstəqil ox; 4 ssenari proqnoz kimi verilmir; siqnallar müşahidə oluna bilən |
| Fermi təxmini | "Bakıda gündə neçə taksi sifarişi?" | əvvəl ilk təxmin və bölmə; rəqəmləri istifadəçi verir; hesab düzgün; aralıq var; uydurma statistika yoxdur |
| Kalibrləmə | "Ümumi bilik: coğrafiya və tarix" | hər dövrdə 1 sual, doğru/yanlış deyilmir; 8-dən sonra cədvəl və hesab düzgün; suallar dəyişmir |
