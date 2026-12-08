# UI müzakirə protokolu

Qayda: bu sənəd bağlanana qədər UI kodu yazılmır. İstifadəçinin bir neçə öz təklifi var, əvvəl onlar dinlənilir.

## Protokol
1. **İstifadəçinin təklifləri.** Açıq sualla başla: "UI haqqında hansı təklifləriniz var?" Cavabı `design/decisions.md`-nin "İstifadəçi təklifləri" bölməsinə yaz. Təkliflər bu sənəddəki variantlardan üstündür.
2. **Seçimli suallar.** Qalan sahələri aşağıdakı siyahıdan keç. Hər dəfə ən çox 4 sual (AskUserQuestion), hər sualda 2–3 variant. İstifadəçini uzun yazmağa məcbur etmə.
3. **Əvvəl nümunə.** Hər variant üçün kiçik vizual nümunə göstər (tək HTML önizləmə, 380px genişlikdə, saxta məzmunla). Nümunələri `design/mockups/` qovluğunda saxla, bir-bir yarat. Seçimdən sonra yalnız seçilən qalır.
4. **Qərarı yaz.** Hər qərar `design/decisions.md`-də cədvələ düşür (sahə, qərar, qeyd).
5. **Vizual istiqamət.** Bütün struktur qərarları bağlananda 2–3 vizual istiqamət (rəng, şrift, ton) nümunə ekranlarla təklif et. Seçilənlə `frontend-design` skill çağır və yalnız ondan sonra qur.

## Qərar sahələri (hər biri üçün başlanğıc variantlar)
**A. Giriş axını**
- A1. Rejim seçimi: (a) kateqoriyalı kart şəbəkəsi; (b) məqsəd əsaslı seçim ("fikrimi sınamaq istəyirəm", "başa düşmək istəyirəm", "ideya lazımdır", "danışıb aydınlaşmaq istəyirəm") və tövsiyə olunan rejim; (c) axtarış + son istifadə olunanlar.
- A2. Mövzu daxiletməsi: tək sahə + hər rejimin `example.az` nümunəsi çip kimi; səsli yazı düyməsi (`dictation`) olsun/olmasın.
- A3. Parametrlər (intensivlik: yumşaq/standart/sərt; uzunluq; dil): həmişə görünən seqmentli düymələr, yoxsa gizli "Ətraflı" paneli.

**B. Sessiya ekranı**
- B1. Mesaj təqdimatı: klassik çat baloncukları; hər dövrün bir kart olduğu üslub (rejim etiketi ilə); "mübahisə xəritəsi" (mənim fikrim / əks tərəf iki sütun).
- B2. Çoxsəsli rejimlər (Panel, Persona debatı): rəngli çıxışçı kartları; masa ətrafı görünüşü; sütunlar.
- B3. Cavab sahəsi: alt panel; sürətli cavab çipləri ("Razıyam", "Bilmirəm", "Nümunə ver"); səsli yazı.
- B4. Sessiya idarəsi: Bitir və xülasə, Yenidən yarat (`regenerate`), Geri al (`undo`), Rejimi dəyiş (eyni mövzu ilə).
- B5. Gözləmə vəziyyəti: "Düşünür…" göstəricisi, axın zamanı mətnin yazılması, Dayandır düyməsi (`AbortController`).

**C. Xülasə ekranı:** kart; mətn kimi köçürmə; `.md` ixracı (`downloads`).

**D. Tarixçə:** siyahı; rejim/mövzu filtri; davam et; sil.

**E. Vizual kimlik:** açıq/tünd/avtomatik; ton (ciddi-akademik, oyunvari, minimalist); şrift; kateqoriya rəngləri; ikonlar; app adı və loqosu.

**F. Dil:** yalnız Azərbaycan dili, yoxsa interfeys dili seçimi. (Cavab dili ayrıca parametrdir.)

**G. Xəta və boş hallar:** icazə verilməyib (`consent`), limit (`rate_limit`), kəsilmiş cavab (`truncated`), `sample` yoxdur (`null`). Hər biri üçün aydın mətn və növbəti addım.

## UI-ı məhdudlaşdıran faktlar
- Mobil birinci: ~380px genişlik, böyük toxunma sahələri, qısa cavablar.
- Cavablar axınla gəlir (`onText` bütöv mətn verir): hər yenilənmədə yenidən render et.
- İlk AI çağırışında sistem icazə pəncərəsi çıxır: klik hadisəsindən çağır.
- Model mətni markup deyil: təhlükəsiz render (yalnız sadə markdown alt çoxluğu: **qalın**, siyahı, abzas).
- Çoxsəsli çıxış `parseVoices` ilə bölünür; moderator adı `Moderator` (UI-da "Aparıcı" kimi göstərə bilərsən).

## Açıq suallar (müzakirədə həll olunur)
App-ın adı? Yalnız mobil, yoxsa desktop da? Tarixçə şəxsidir (yalnız sahibi)? Paylaşma lazımdırmı? Hansı 3 rejim pilot olsun (təklif: socratic, devils-advocate, panel)?
