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

## Qərarlar
"İstifadəçi" = istifadəçi seçdi. "Default" = Claude təklifi, etiraz olmadığı üçün qəbul edildi (dəyişə bilər).

| Sahə | Qərar | Qeyd |
|------|-------|------|
| A1 Rejim seçimi | Üstdə 4 kateqoriya tabı, altında tünd kart yığını. Kartda ad, iki sətir izah: **"Nə vaxt:"** (`when.az`, hansı vəziyyətdə lazımdır) və **"Nə alırsan:"** (`gain.az`, sonda nə əldə edirsən), etiketlər mərcan-açıq; sağ altda "Başla →". `tagline.az` (rejim necə işləyir) mövzu ekranında qalır. Hər sətir ən çox 70 simvol (build yoxlayır). | İstifadəçi (2026-12-08: köhnə tagline "nə işə yaradığını" aydın demirdi). İngiliscə adlar (Steelman, Red team...) olduğu kimi qalır. |
| A1b Kateqoriyalar | Klassik-akademik adlar, 8 qrup: Tənqid və sınaq (tab "Tənqid"), İdrak və öyrənmə ("İdrak"), Fəlsəfə və dialektika ("Fəlsəfə"), Yaradıcılıq və aydınlıq ("Yaradıcılıq"), Qərar və planlama ("Qərar"; 2026-12-09-a qədər "Strategiya"), Strategiya və rəqabət ("Strategiya", 2026-12-09), Simulyasiya və məşq ("Simulyasiya", 2026-12-09), Özünüdərk və inkişaf ("Özünüdərk", 2026-12-09). Tablar 375px-də iki sıraya düşür (qəbul edildi). Tablar 375px-də bir sırada (daha dar ekranda iki sıraya keçir). Mövzu ekranının üstündə qısa tab adı (uzun ad model çipinin yanında kəsilir). | İstifadəçi (2026-12-08). Əvvəlki məqsəd adları ("Fikrini sına"...) istifadəçiyə ciddi görünmədi. |
| A1d Xəbərdarlıq qeydi və kilidli ton | Rejimdə `notice.az` varsa: kartda nişan (`badge.az`, yoxdursa "Diqqət"), mövzu ekranında tagline altında çərçivəli qeyd (mərcan halqa), söhbətdə mövzu sətrinin altında bir sətir (`noticeShort.az`, yoxdursa tam qeyd). `fixed.intensity` varsa ayarlarda Ton passivdir, altında "Bu rejimdə həmişə: Sərt."; istifadəçinin saxlanmış tonu digər rejimlər üçün qalır. İlk istifadə: Amansız rəqabət. Hakim, Mentor, Gələcək özün üçün qeyd hələ qərarlaşmayıb. | İstifadəçi (2026-12-09). |
| A1c Altı papaq | Növbə ilə: hər dövrdə bir papaq (Ağ, Qırmızı, Qara, Sarı, Yaşıl, Mavi), istifadəçi düşünür, Claude əlavə edir; mərhələ zolağı 6 hissəli. Çoxsəsli panel variantı seçilmədi. | İstifadəçi (2026-12-08). |
| A2 Mövzu daxiletməsi | Kartdan sonra sadə ekran: rejim adı (böyük, nazik), `inputLabel.az`, tək mətn sahəsi, `example.az` çip kimi (toxunanda sahəyə yazılır), "Başla →". Üst paneldə eyni model/effort çipi. | Default. Mikrofon v1-də yoxdur. |
| A3 Parametrlər | Üst paneldə çip ("Sonnet · orta"). Toxunanda alt pəncərə: Model (Avto / Opus 5.5 / Sonnet 5.5 / Haiku 5.5), Effort (Avto / aşağı / orta / yüksək), Ton (yumşaq / standart / sərt), Uzunluq (qısa / orta / uzun), Cavab dili (AZ / EN / TR / RU). | İstifadəçi. Avto = rejimin `modelTier`-i. Dəyişiklik növbəti çağırışdan keçərlidir. Cavabdakı `modelApplied` göstərilir. |
| B1 Mesaj təqdimatı | AI cavabı tünd kartda; üstündə dövr nömrəsi (`02`, nazik) və rejim adı. İstifadəçi mesajı krem fonda, solda mərcan xətt, "sən" etiketi. | İstifadəçi. |
| B2 Çoxsəsli rejimlər | Hər çıxışçı ayrıca tünd kartda; solda dairə işarəsi (dolu mərcan / xətli / halftone / dolu krem) + ad. Aparıcı (`Moderator`) mərcan zolaqlı ayrıca blok (ad mətn rəngində: mərcan açıq fonda kontrast vermir). | İstifadəçi. `parseVoices`. |
| B3 Cavab sahəsi | Alt panel: mətn sahəsi + mərcan "→". Üstündə sürətli çiplər: "Nümunə ver", "Bilmirəm"; `truncated` olanda "Davam et". | İstifadəçi. |
| B4 Sessiya idarəsi | Alt sırada görünən "Bitir və xülasə". ☰ menyuda: Yenidən yarat, Geri al, Rejimi dəyiş (eyni mövzu), Yeni sessiya. | Default. |
| B5 Gözləmə vəziyyəti | Mətn gələnə qədər tünd kartda "Düşünür…" + yavaş fırlanan halftone dairə. Axında mətn canlı yazılır. Göndər oxu "Dayandır ■" olur. | Default. `AbortController`. |
| C Xülasə ekranı | Böyük nazik rəqəm (dövr sayı), rejim + mövzu, xülasə tünd kartda. Düymələr: Köçür, Sessiyaya qayıt, Yeni sessiya. `.md` yüklə Mərhələ 5-də (`downloads` capability; sandbox birbaşa yükləməyə icazə vermir). | Default. |
| D Xülasələr paneli | Rejim seçimi ekranının üst panelində "Xülasələr" düyməsi (say ilə). Panel: kateqoriyalar alt-alta bölmələr (başlıq + say), hər xülasə açılıb-bağlanan qutu (`<details>`): başlıq = mövzu, altında rejim, dövr sayı, tarix; içində xülasə, Köçür, Sil (iki addımlı təsdiq). Xülasə "Bitir və xülasə"dən sonra avtomatik saxlanır; eyni sessiyanın yeni xülasəsi köhnəni əvəz edir. Şəxsidir (yalnız sahibi). | İstifadəçi (4 sual). `db` + `user`. |
| D2 Söhbətlər paneli | Rejim seçimi ekranında "Xülasələr"in yanında ayrıca "Söhbətlər" düyməsi (say ilə). Panel: xülasəsi alınmamış söhbətlər (yenidən birinci), toxunanda söhbət olduğu yerdən açılır; × ilə iki addımlı silmə. Söhbət hər uğurlu addımdan sonra saxlanır; xülasə alınanda "Xülasələr"ə keçir. | İstifadəçi. |
| D3 Məşqçi rəyi | Xülasənin sonunda "Məşqçi rəyi": Aydınlıq, Sübut, Məntiq (1–5), + güclü tərəf, − zəif tərəf, → növbəti dəfə üçün məsləhət. Ballar statistikada izlənir. | İstifadəçi (rəy + ballar). |
| D4 Növbəti suallar | Xülasədə 2–3 sual düymə kimi; toxunanda eyni rejimin mövzu ekranı sualla dolu açılır. | İstifadəçi. |
| D5 Axtarış və statistika | Xülasələr panelinin yuxarısında: söhbət sayı, bu həftə, ardıcıl günlər, ən çox işlənən rejim, son 5 xülasənin orta balları (əvvəlki 5 ilə fərq oxu). Axtarış: mövzu, rejim adı və xülasə mətni üzrə (2+ xülasə olanda görünür). | İstifadəçi. |
| D6 Arqument xəritəsi | Xülasə ilə birlikdə yaranır (əlavə Claude çağırışı yoxdur): xülasə sorğusuna `<map>` bloku əlavə olunur. Görünüş **ağac**: yuxarıda mərkəz (tezis / plan / sual), altında budaqlar (etiraz / risk / baxış), hər budağın altında sənin cavabın və status dairəsi: dolu = cavablandı, halqa = açıq qaldı, yarım = qəbul etdin. Sonra "Həll olunmamış" siyahısı və son nəticə (yenilənmiş tezis / sintez...). Xülasə ekranında və Xülasələr panelində görünür, Köçür mətninə düşür. Yalnız mübahisə rejimlərində (10): Fikrini sına qrupu (5), Qərar və perspektiv qrupu (4), Sokratik. Etiketlər rejimə görə `modes/<id>.md`-də. | İstifadəçi (2026-12-08, 3 sual). Statusda "güzəşt etdin" əvəzinə "qəbul etdin" (Panel kimi rejimlərə də uyğun). |
| D7 Mərhələ göstəricisi | Sessiyada mövzu sətrinin altında hissəli nazik zolaq + "2/5 · Sınaq: tərifinə uymayan hal". Toxunanda alt pəncərədə bütün mərhələlər izahı ilə, cari olan seçilmiş. Mərhələni model hər cavabın sonunda gizli `<stage n="K"/>` işarəsi ilə bildirir (ekranda görünmür); işarə yoxdursa son məlum mərhələ qalır. Yalnız aydın addımları olan 7 rejimdə: Sokratik, 5 niyə, First principles, Dialektika, Teach-back, Brainstorm, Fikir təcrübəsi. | İstifadəçi (2026-12-08). |
| E Vizual kimlik | Referans üslub (yuxarıda). Açıq tema əsasdır; sistem tündsə tünd variant (kömür fon, krem mətn, mərcan qalır) Əl ilə tema keçidi yoxdur: temanı Claude görünüşü özü verir (`data-theme`), artifact qaydası. Loqo: mərcan dairə + nazik "Agora". | Default (artifact qaydası). |
| F Dil | İnterfeys yalnız Azərbaycan dilində. UI mətnləri bir obyektdə toplanır (sonra dil əlavə etmək asan). Cavab dili ayrıca ayardır. | İstifadəçi. |
| G Xəta və boş hallar | Xətli (tünd olmayan) kart + qısa izah + bir düymə. `consent`: "AI icazəsi verilməyib" + "Yenidən cəhd". `rate_limit`: "Limitə çatdın, bir az sonra yenə yoxla" (avtomatik təkrar yoxdur). `truncated`: "Davam et" çipi. `sample` null: "Bu görünüşdə AI işləmir", AI düymələri gizlənir. | Default. |
| Giriş ekranı | Yalnız ilk açılışda: böyük başlıq, dairələr, "Başla →". Sonra birbaşa rejim seçimi. | İstifadəçi. Yadda saxlama `localStorage` (try/catch). |
| H1 Zəncirlər: giriş | Qrup tablarının sonunda 9-cu tab **"Zəncirlər"** (mərcan rəngdə). Altında kataloq üslubunda tünd kartlar: ad, addım sırası (dairələr + rejim adları + oxlar), "Nə vaxt:", altda "3 addım · ən az 6 sorğu" və "Başla →". Alt başlıq "37 rejim, 8 qrup, 6 zəncir". Mövzu ekranı rejimlərdəki kimi (`inputLabel`, `example` çipi), ad altında addım sırası və minimum sorğu sayı. | İstifadəçi (2026-12-09, maket `design/mockups/chains-options.html` 1A). |
| H2 Zəncirlər: addım göstəricisi | Söhbətdə üst paneldə kompakt çip **"2/3 Steelman"** (tünd). Toxunanda alt pəncərə: zəncirin adı, "3 addım · ən az 6 sorğu", bütün addımlar şaquli xəttdə (bitdi / indi / qarşıda; ad = `label`, altında rejim adı və `hint`), bitmiş addımın xülasəsinə baxmaq olur. Hər addım ayrı söhbətdir; rejimin öz mərhələ zolağı, Geri al, Yenidən yarat, ayarlar qalır. Altda "Bitir və xülasə" əvəzinə "Növbəti addım: <rejim>" (son addımda "Zənciri bitir"). | İstifadəçi (2026-12-09, 2C). |
| H3 Zəncirlər: keçid | "Növbəti addım"dan sonra keçid ekranı: "Addım 1 bitdi · Sokratik", başlıq "<növbəti rejim>-a nə ötürülsün?", xülasə **redaktə oluna bilən** sahədə (mərcan çərçivə, simvol sayı), izah "Lazımsızı sil, vacibi əlavə et. <rejim> yalnız bu mətni görür." Düymələr: "Davam et: <rejim> →" (mərcan) və "Addıma qayıt". Redaktə olunmuş mətn baton olur və hesabatda da o görünür. Mühərrikə əlavə lazımdır: keçidi iki addıma bölmək (xülasə → istifadəçinin mətni ilə başlanğıc). | İstifadəçi (2026-12-09, 3A). Səbəb: `PLAN-ADDITIONS.md` risk cədvəli (xülasə vacib nüansı itirə bilər). |
| H4 Zəncirlər: hesabat | Xülasə ekranı üslubunda: böyük nazik rəqəm (addım sayı), "addım · <zəncir adı>", mövzu. Tünd paneldə şaquli addım xətti: hər addım ad (`label`), rejim + dövr sayı, 2 sətirlik xülasə, "tam xülasə" (açılır). Düymələr: Köçür, Yeni zəncir. Əlavə Claude sorğusu yoxdur (`report()`). | İstifadəçi (2026-12-09, 4A). |
| H5 Zəncirlər: default-lar | Minimum sorğu sayı kartda və mövzu ekranında kiçik sətirdə. Yalnız irəli: addım keçmək və geri qayıtmaq yoxdur; ☰ menyuda "Zənciri burada bitir" (hesabata keçir). Bitməmiş zəncir "Söhbətlər" panelində "Zəncir" etiketi ilə, olduğu addımdan davam edir. Hesabat "Xülasələr" panelində ayrıca "Zəncirlər" bölməsində saxlanır. | Default (istifadəçi etiraz etmədi, 2026-12-09). |

## Vizual tokenlər (nümunə ekranlardan, `design/mockups/agora-screens.html`)
- Rənglər: kağız `#EFE6DB`, mərcan `#E8573F`, kömür kart `#474443`, mətn `#353130`, krem mətn `#F5EEE5`, solğun `#877F78` / `#BDB3AA`.
- Şriftlər: **Josefin Sans** (başlıqlar, böyük nazik rəqəmlər, loqo) + **Albert Sans** (mətn, düymələr). Hər ikisi `ə Ə ğ ı ş` dəstəkləyir (brauzerdə yoxlanılıb). Jost, Outfit, Urbanist, Figtree, Sora, Red Hat Display `ə`-ni dəstəkləmir: istifadə etmə.
- Ox: uzun nazik SVG ox (mərcan), mətnə `→` simvolu əlavə edilmir.
- Dekor dairələr: dolu mərcan, nazik mərcan halqa, halftone (radial-gradient nöqtələr + mask). Mətnin üstünə düşməməlidir.

## Pilot rejimlər
`socratic` (tək səs), `devils-advocate` (bir-iki dövrlü sınaq), `panel` (çoxsəs).

## App adı
**Agora** (istifadəçi seçdi). Repo adı hələlik `thinking-modes-app` qalır.
