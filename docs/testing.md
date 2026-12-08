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
- 29 rejimin hər birində bütün `checks` ən az bir normal mövzuda keçir.
- 7 yeni rejim (Çətin söhbət, Müsahibəçi, Müdafiə komissiyası, İnamı yenilə, Hakim, Mentor, Gələcək özün) və 6 zəncir üçün əl sınaqları: `PLAN-ADDITIONS.md` 7-ci bölmə. Status: gözləyir (2026-12-09). Zəncirlər UI qurulandan sonra sınanır.
- Mobil ölçüdə sessiya başlayır, cavab axınla gəlir, xülasə alınır, tarixçədən davam edilir.
