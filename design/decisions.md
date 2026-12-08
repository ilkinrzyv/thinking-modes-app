# UI qərar jurnalı

Bu fayl UI müzakirəsindən sonra doldurulur (`docs/ui-discussion.md`). Qərar yoxdursa UI kodu yazılmır.

## İstifadəçi təklifləri
1. **Vizual üslub: referans şəkil** (E-reader konsepti, 6 ekran; məzmun yox, yalnız üslub götürülür). Şəkil lokal saxlanılır: `design/reference/style-reference.jpg` (müəllif hüququna görə repoya düşmür, `.gitignore`).
   - Fon: isti krem/bej (~`#EFE6DA`). Əsas aksent: mərcan-qırmızı (~`#E8604C`). Kartlar: tünd kömür boz (~`#4A4846`), içində krem mətn.
   - Böyük dairələr kəsilmiş şəkildə kənarlardan çıxır (dolu mərcan, nazik xətli dairələr, halftone nöqtəli dairələr).
   - Tipoqrafiya: nazik/yüngül həndəsi sans; böyük başlıqlar yüngül çəkidə; çox böyük nazik rəqəmlər (`23`, `07`) vurğu kimi; kiçik etiketlər.
   - Kartlar böyük radiuslu, üst-üstə yığılan tünd panellər; hər kartda başlıq + qısa mətn + sağ altda mərcan `→` ox və kiçik etiket.
   - Nazik ayırıcı xətlər, ikon sırası, minimal üst panel (← geri, ☰ menyu).
   - Ekran tipləri: giriş (böyük başlıq + ox), siyahı (kart yığını), seçim (böyük rəqəm karuseli), oxu (tünd kartda mətn), pleyer, profil/tarixçə (böyük rəqəmli statistika).
2. **Model və effort seçimi debat (sessiya) səhifəsinin özündə** olsun.
3. **Vizual icra `frontend-design` skill ilə.**
4. **Mobilə uyğun** (mobil birinci, desktopda da işləsin).
5. **İş GitHub-da public repoda saxlanılsın**: https://github.com/ilkinrzyv/thinking-modes-app
6. **Referans yalnız ilhamdır, surət olmamalıdır** (birinci nümunə referansa çox bənzədiyi üçün rədd edildi). 3 istiqamət göstərildi (`design/mockups/directions.html`: A Stoa, B Dialoq, C Bülöv), istifadəçi **A. Stoa**-nı seçdi.

## Qərarlar
"İstifadəçi" = istifadəçi seçdi. "Default" = Claude təklifi, etiraz olmadığı üçün qəbul edildi (dəyişə bilər).

| Sahə | Qərar | Qeyd |
|------|-------|------|
| A1 Rejim seçimi | Üstdə 4 kateqoriya tabı, altında tünd kart yığını. Kartda ad, `tagline.az`, sağ altda "Başla →". | İstifadəçi. Referansın 2-ci ekranı. |
| A2 Mövzu daxiletməsi | Kartdan sonra sadə ekran: rejim adı (böyük, nazik), `inputLabel.az`, tək mətn sahəsi, `example.az` çip kimi (toxunanda sahəyə yazılır), "Başla →". Üst paneldə eyni model/effort çipi. | Default. Mikrofon v1-də yoxdur. |
| A3 Parametrlər | Üst paneldə çip ("Sonnet · orta"). Toxunanda alt pəncərə: Model (Avto / Opus 5.5 / Sonnet 5.5 / Haiku 5.5), Effort (Avto / aşağı / orta / yüksək), Ton (yumşaq / standart / sərt), Uzunluq (qısa / orta / uzun), Cavab dili (AZ / EN / TR / RU). | İstifadəçi. Avto = rejimin `modelTier`-i. Dəyişiklik növbəti çağırışdan keçərlidir. Cavabdakı `modelApplied` göstərilir. |
| B1 Mesaj təqdimatı | AI cavabı zeytun kartda; üstündə dövr nömrəsi Roma rəqəmi ilə (`II`, oxra kursiv) və rejim adı. İstifadəçi mesajı açıq fonda, nazik çərçivəli, sağa yaslanmış blokda, "sən" etiketi. | İstifadəçi (Stoa üslubunda). |
| B2 Çoxsəsli rejimlər | Hər çıxışçı ayrıca zeytun kartda; solda kiçik tağ işarəsi (dolu oxra / xətli / sütun xətli / dolu krem) + ad. Aparıcı (`Moderator`) açıq fonda, oxra tağ işarəsi və kursiv "Aparıcı" adı ilə. | İstifadəçi. `parseVoices`. |
| B3 Cavab sahəsi | Alt panel: mətn sahəsi + mərcan "→". Üstündə sürətli çiplər: "Nümunə ver", "Bilmirəm"; `truncated` olanda "Davam et". | İstifadəçi. |
| B4 Sessiya idarəsi | Alt sırada görünən "Bitir və xülasə". ☰ menyuda: Yenidən yarat, Geri al, Rejimi dəyiş (eyni mövzu), Yeni sessiya. | Default. |
| B5 Gözləmə vəziyyəti | Mətn gələnə qədər zeytun kartda "Düşünür…" + yavaş "nəfəs alan" sütun xətli tağ. Axında mətn canlı yazılır. Göndər düyməsi "Dayandır ■" olur. | Default. `AbortController`. |
| C Xülasə ekranı | Böyük nazik Roma rəqəmi (dövr sayı, məs. `VI`), rejim + mövzu, xülasə zeytun vərəqdə (başlıqlar oxra kursiv). Düymələr: Köçür, `.md` yüklə, Yeni sessiya. | Default. `downloads`. |
| D Tarixçə | Mərhələ 5. Referansın profil ekranı üslubu: böyük rəqəmlər (sessiya sayı, bu həftə), sessiya kartları (rejim, mövzu, tarix), davam et, sil. Şəxsi (yalnız sahibi). | Default. `db` + `user`. |
| E Vizual kimlik | **Stoa** (antik meydan): tağlar, sütun xətləri, zeytun yaşılı + oxra, yumşaq serif başlıqlar, Roma rəqəmləri. Açıq tema əsasdır; sistem tündsə tünd variant (fon `#1F2621`, kart `#2F3B33`, mətn `#EEE8DC`, oxra qalır) + ☰ menyuda əl ilə keçid. Loqo: kiçik oxra tağ + kursiv "Agora". | İstifadəçi seçdi (3 istiqamətdən). Tünd variant artifact qaydasıdır. |
| F Dil | İnterfeys yalnız Azərbaycan dilində. UI mətnləri bir obyektdə toplanır (sonra dil əlavə etmək asan). Cavab dili ayrıca ayardır. | İstifadəçi. |
| G Xəta və boş hallar | Xətli (tünd olmayan) kart + qısa izah + bir düymə. `consent`: "AI icazəsi verilməyib" + "Yenidən cəhd". `rate_limit`: "Limitə çatdın, bir az sonra yenə yoxla" (avtomatik təkrar yoxdur). `truncated`: "Davam et" çipi. `sample` null: "Bu görünüşdə AI işləmir", AI düymələri gizlənir. | Default. |
| Giriş ekranı | Yalnız ilk açılışda: böyük başlıq, dairələr, "Başla →". Sonra birbaşa rejim seçimi. | İstifadəçi. Yadda saxlama `localStorage` (try/catch). |

## Vizual tokenlər: Stoa (`design/mockups/agora-screens.html`)
- Rənglər: kağız `#E6E0D4`, mətn `#252A22`, zeytun kart `#2F3B33`, krem mətn `#EEE8DC`, oxra `#D4912A`, solğun `#6F6D64` / `#B3B8AC`. Oxra açıq fonda mətn rəngi kimi istifadə olunmur (kontrast zəifdir), yalnız fiqur və zeytun üstündə mətn.
- Şriftlər: **Fraunces** (başlıqlar, Roma rəqəmləri, loqo; `opsz` 144, yüngül çəki, kursiv vurğular) + **Hanken Grotesk** (mətn, düymələr).
- Motivlər: tağ (yuxarısı yarımdairə: dolu oxra, dolu zeytun, nazik xətli, sütun xətli `repeating-linear-gradient`), stilobat (fiqurların durduğu nazik tünd xətt). Rejim kartları tağ başlıdır; mövzu paneli böyük tağdır. Dekor mətnin üstünə düşmür.
- Düymələr: həb formalı (zeytun və ya oxra), kiçik "Başla" linki oxra + qısa xətt.
- `ə`-ni dəstəkləyən şriftlər (brauzerdə yoxlanılıb): Fraunces, Hanken Grotesk, Young Serif, Playfair Display, Cormorant Garamond, Literata, Newsreader, Spectral, Petrona, Libre Caslon Display, Space Grotesk, Unbounded, Onest, Epilogue, Archivo, Schibsted Grotesk, Familjen Grotesk, Commissioner, Geologica, Inter Tight, Host Grotesk, Big Shoulders Display, Chivo, Martian Mono, Josefin Sans, Lexend, Montserrat, Albert Sans. **Dəstəkləməyənlər:** Jost, Outfit, Urbanist, Figtree, Sora, Red Hat Display, Gloock, DM Serif Display, Instrument Serif/Sans, Bodoni Moda, Bricolage Grotesque, Syne, Manrope, Golos Text, Rubik.

## Pilot rejimlər
`socratic` (tək səs), `devils-advocate` (bir-iki dövrlü sınaq), `panel` (çoxsəs).

## App adı
**Agora** (istifadəçi seçdi). Repo adı hələlik `thinking-modes-app` qalır.
