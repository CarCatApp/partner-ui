# Xidmət kataloqu — User Story-lər və Acceptance Criteria

> **Məhsul:** HyperServis admin paneli  
> **Bölmə:** Xidmətlər (Services) + Tənzimləmələr  
> **Rol:** Servis administratoru (Service Admin)  
> **Dil:** Azərbaycan dilində təsvir, texniki termini ingiliscə saxlamaq olar  

---

## Story-lərin xülasəsi

| ID | Başlıq | Priority |
|---|---|---|
| US-CAT-01 | Xidmət istiqamətini aktiv/deaktiv etmək | Must |
| US-CAT-02 | Hyper Extra paketinin ad və qiymətini idarə etmək | Must |
| US-CAT-03 | Hyper Extra daxilində xidmətləri açıb-bağlamaq və saylarını dəyişmək | Must |
| US-CAT-04 | Fərdi dövri qulluq xidmətlərinin qiymətini təyin etmək | Should |
| US-CAT-05 | Alqı-Satqı yoxlanış siyahısını idarə etmək və paket qiyməti qoymaq | Must |
| US-CAT-06 | Hər xidmətə uyğun marka/model kataloqu yaratmaq | Must |
| US-CAT-07 | Mühərrik yağı kataloqunda ad, seriya və özüllük əlavə etmək | Must |
| US-CAT-08 | Kataloqu standart vəziyyətə qaytarmaq | Could |
| US-CAT-09 | Kataloqda axtarış və sürətli naviqasiya | Should |
| US-CAT-10 | Kataloqun slot yaratma axını ilə uzlaşması | Must |
| US-CAT-11 | "Xidmət tamamlanarkən" kataloqdan material seçimi | Must |
| US-CAT-12 | Kataloq başlıqlarının AZ/EN dil dəstəyi | Should |
| US-CAT-13 | Kataloq məlumatlarının buludda saxlanması | Should |

---

## US-CAT-01 — Xidmət istiqamətini aktiv/deaktiv etmək

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, paneldə göstərilən xidmət istiqamətlərini (Dövri Qulluq, Təmir Xidməti, Yoxlanış, Alqı-Satqı) istədiyim zaman aktiv və ya deaktiv edə bilim,  
**ki**, müştərilərə yalnız cari vaxtda təklif etdiyim xidmətləri görünür olsun.

### Description
"Xidmətlər" səhifəsində 4 əsas kateqoriya kartı göstərilir. Yalnız "Dövri Qulluq" və "Alqı-Satqı" daxili detallı idarəetməyə açılır; "Təmir Xidməti" və "Yoxlanış" sadəcə ON/OFF switch ilə aktivləşdirilir/bağlanır. Deaktiv olan xidmət istiqaməti slot yaratma və rezervasiya axınlarında görünməməlidir.

### Priority
**Must**

### Acceptance Criteria
- **Given** admin "Xidmətlər" səhifəsini açıb,  
  **When** "Təmir Xidməti" kartındakı Switch-ə klikləyir,  
  **Then** Switch ON vəziyyətdən OFF vəziyyətinə keçir və kartın fonu passiv rəng alır.

- **Given** "Yoxlanış" istiqaməti deaktiv edilib,  
  **When** admin yeni slot yaratma ekranına daxil olur,  
  **Then** "Yoxlanış" seçimi siyahıda görünmür.

- **Given** admin səhifəni yeniləyir,  
  **When** localStorage əvvəlki seçimi oxuyur,  
  **Then** son aktiv/deaktiv vəziyyət saxlanılır.

---

## US-CAT-02 — Hyper Extra paketinin ad və qiymətini idarə etmək

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, Hyper Extra paketinin satış adını və ümumi qiymətini özüm yazabilm,  
**ki**, kataloqda müştəriyə göstərilən təklif mənim biznes parametrlərimə uyğun olsun.

### Description
"Dövri Qulluq > Paketlər" tabunda yeganə paket kartı (Hyper Extra) göstərilir. Kartda paket adı redaktə olunan text input, qiymət AZN ilə numeric input və aktiv/deaktiv Switch olur. Paket adı boş qaldıqda kataloq adına (Hyper Extra) fallback edir.

### Priority
**Must**

### Acceptance Criteria
- **Given** admin "Paketlər" tabundadır,  
  **When** paket adı sahəsinə "Premium Care" yazır,  
  **Then** yazılan dəyər real-time olaraq kartda və saxlanılan state-də əks olunur.

- **Given** admin qiymət sahəsinə "149" daxil edir,  
  **When** başqa sahəyə keçir,  
  **Then** qiymət 149 ₼ kimi göstərilir və mənfi dəyər qəbul olunmur.

- **Given** paket adı boşaldılıb,  
  **When** səhifə yenidən yüklənir,  
  **Then** standart "Hyper Extra" adı göstərilir.

- **Given** paket deaktiv edilib,  
  **When** admin slot generatorunda paket seçimi açır,  
  **Then** Hyper Extra paketi seçilə bilməz.

---

## US-CAT-03 — Hyper Extra daxilində xidmətləri açıb-bağlamaq və saylarını dəyişmək

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, Hyper Extra paketinə daxil olan hər bir xidmətin (məs. Mühərrik yağı, Hava filtri və s.) aktivliyini və sayını təyin edə bilim,  
**ki**, paketin tərkibi müştəriyə təqdim etdiyim faktiki işlərə uyğun olsun.

### Description
Paket cədvəli 4 qrup üzrə bölünür: DƏYİŞDİRMƏ, ƏLAVƏ ETMƏ, YOXLANIŞ VƏ DİAQNOZ, Servis göstəricisi. Hər sətirdə xidmətin adı və Hyper Extra sütununda Switch var. Bəzi xidmətlərdə (countable) Switch-in altında +/- say düymələri çıxır. Deaktiv edilmiş xidmət paket təklifində və slot yaratmada görünmür.

### Priority
**Must**

### Acceptance Criteria
- **Given** admin "Paketlər" cədvəlindədir,  
  **When** "Mühərrik yağı" sətirindəki Switch-i OFF edir,  **Then** həmin xidmət paket tərkibindən çıxarılır və növbəti dəfə paket detalları açılanda görünmür.

- **Given** "Şüşəyuyan mayesi" countable xidmətidir,  
  **When** admin "+" düyməsinə iki dəfə basır,  **Then** say 0-dan 2-yə yüksəlir və paketdə "2 ədəd Şüşəyuyan mayesi" kimi əks olunur.

- **Given** xidmət deaktivdir,  
  **When** admin countable say düymələrini sıxır,  **Then** düymələr disabled qalır və dəyişiklik baş vermir.

- **Given** admin dəyişiklik edib səhifəni tərk edir,  
  **When** geri qayıdır,  **Then** son açılıb-bağlanma və say dəyişiklikləri saxlanılıb.

---

## US-CAT-04 — Fərdi dövri qulluq xidmətlərinin qiymətini təyin etmək

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, paketdən kənar fərdi dövri qulluq xidmətlərinə (Sadə / Nisbətən mürəkkəb / Mürəkkəb) qiymət təyin edə bilim,  
**ki**, müştəri yalnız bir iş gördürmək istəyəndə də aydın təklif ala bilsin.

### Description
"Dövri Qulluq > Fərdi dövri qulluq xidmətləri" tabunda 15 standart xidmət və 3 çətinlik səviyyəsi (tier) sütunu var. Admin hər xidmətin hər tier-i üçün ayrı qiymət daxil edir. Bu qiymətlər "xidmət tamamlanarkən" (Complete Service) hesablanmada istifadə olunur.

### Priority
**Should**

### Acceptance Criteria
- **Given** admin "Fərdi dövri qulluq xidmətləri" tabundadır,  
  **When** "Hava filtri dəyişimi"nin "Sadə" sütununa "35" yazır,  **Then** dəyər saxlanılır və yalnız həmin xidmətin "Sadə" qiyməti 35 ₼ olur.

- **Given** admin boş qiymət sahəsinə qalır,  
  **When** hesablanma aparılır,  **Then** boş sahə 0 ₼ kimi qəbul olunur və ya seçim siyahısında göstərilmir.

- **Given** səhifə yenidən yüklənir,  
  **When** localStorage state oxunur,  **Then** bütün tier qiymətləri son dəyişikliklər ilə bərpa olunur.

---

## US-CAT-05 — Alqı-Satqı yoxlanış siyahısını idarə etmək və paket qiyməti qoymaq

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, avtomobil alqı-satqı yoxlanış paketində hansı maddələrin olduğunu, aktivliyini və ümumi paket qiymətini idarə edə bilim,  
**ki**, alıcıya / satıcıya təqdim etdiyim yoxlanış paketi şəffaf və tənzimlənə bilər olsun.

### Description
"Alqı-Satqı" kateqoriyasına daxil olanda 14 yoxlanış başlığı olan cədvəl və sağda "Alqı-Satqı" paket kartı görünür. Hər başlığın qarşısında Switch var. Paket kartında ümumi qiymət inputu və aktiv/deaktiv Switch var. Deaktiv maddələr yoxlanış hesabatında və təklifdə görünmür.

### Priority
**Must**

### Acceptance Criteria
- **Given** admin "Alqı-Satqı" səhifəsindədir,  
  **When** "Test sürüşü" maddəsini OFF edir,  **Then** həmin maddə xətt üzrə muted/strikethrough görünür və yoxlanış nəticələrində təklif olunmur.

- **Given** admin paket qiymətinə "89" yazır və Switch-i ON edir,  
  **When** müştəri rezervasiya edir,  **Then** "Alqı-Satqı" xidməti 89 ₼ olaraq təklif edilir.

- **Given** bütün 14 maddə aktivdir,  
  **When** admin bir neçəsini bağlayır,  **Then" aktiv maddələrin sayı real-time yenilənir və deaktiv maddələr hesablanmaya daxil deyil.

- **Given** admin səhifəni tərk edir,  **When** geri qayıdır,  **Then** son vəziyyət (aktiv maddələr + qiymət) saxlanılıb.

---

## US-CAT-06 — Hər xidmətə uyğun marka/model kataloqu yaratmaq

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, hər dövri qulluq xidməti üçün istifadə etdiyim marka/model və vahidi qeyd edə bilim,  
**ki**, "xidmət tamamlanarkən" istifadə olunan material və işlər standartlaşsın və səhvlər azalsın.

### Description
"Tənzimləmələr > Xidmətlərə uyğun marka və model" bölməsində 23 dövri qulluq kateqoriyası (məs. Engine Oil Change, Brake Pad Replacement) siyahılanır. Hər kateqoriyanın açılışında mövcud markalar/modellər, onların vahidi (ədəd, litr, dəst və s.) və silmə düyməsi göstərilir. Admin yeni marka/model və vahid əlavə edə bilər. Mühərrik yağı və transmissiya yağı xüsusi seriya/özüllük tələb edir (US-CAT-07).

### Priority
**Must**

### Acceptance Criteria
- **Given** admin "Xidmətlərə uyğun marka və model" bölməsindədir,  
  **When** "Mühərrik yağı dəyişimi" kateqoriyasını açır,  **Then** əvvəlcədən təyin edilmiş markalar (Amsoil, Bardahl və s.) siyahıda görünür.

- **Given** admin "Brake Pad Replacement" kateqoriyasında yeni marka əlavə edir,  
  **When** ad sahəsinə "Brembo P 85 020 (ön dəst)", vahidi "dəst" seçir və əlavə edir,  **Then** yeni sətir kataloqda görünür və digər kateqoriyalara təsir etmir.

- **Given** admin mövcud markanı silir,  
  **When** silmə təsdiq olunur,  **Then** həmin marka kataloqdan çıxarılır və artıq "xidmət tamamlanarkən" seçilmir.

- **Given** admin axtarış sahəsinə "yağ" yazır,  
  **When** axtarış işləyir,  **Then** yalnız adında "yağ" olan kateqoriyalar (mühərrik/transmissiya yağı) görünür.

---

## US-CAT-07 — Mühərrik yağı kataloqunda ad, seriya və özüllük əlavə etmək

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, mühərrik yağı və transmissiya yağı kataloqunda hər yağ üçün ad, seriya və özüllük (viscosity) əlavə edə bilim,  
**ki**, servis işçisi düzgün yağı sifariş etsin və müştəriyə dəqiq məlumat verilsin.

### Description
Mühərrik yağı və transmissiya yağı kateqoriyaları yağ xüsusiyyətlərinə görə fərqlənir: hər yeni əlavədə Ad, Seriya və Özüllük sahələri məcburidır. Özüllük üçün 30 standart seçim (5W-30, 0W-20 və s.) çoxseçimli Popover ilə təklif olunur. Əlavə zamanı vahid avtomatik "litr" olaraq təyin edilir.

### Priority
**Must**

### Acceptance Criteria
- **Given** admin "Mühərrik yağı dəyişimi" kateqoriyasındadır,  
  **When** yeni yağ əlavə edir,  
  **Then** Ad, Seriya və Özüllük sahələri boş olsa, xəta mesajı göstərilir və əlavə olunmur.

- **Given** admin "Ad: Amsoil", "Seriya: Signature", "Özüllük: 0W-30" daxil edir,  
  **When** "Əlavə et" düyməsinə basır,  **Then** yeni sətir "Amsoil Signature 0W-30" kimi siyahıda görünür.

- **Given** admin özüllük seçimini açır,  
  **When** "5W-40" və "0W-30" seçir,  **Then** hər iki dəyər vergüllə ayrılmış şəkildə göstərilir və saxlanılır.

- **Given** admin seriyanı redaktə edir,  
  **When** sahəni boşaldır,  **Then** xəta vəziyyəti yaranır və dəyişiklik saxlanılmır.

---

## US-CAT-08 — Kataloqu standart vəziyyətə qaytarmaq

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, etdiyim bütün kataloq dəyişikliklərini birdən standart (default) vəziyyətə qaytara bilim,  
**ki**, səhv konfiqurasiyanı və ya test məlumatlarını tez təmizləyə bilim.

### Description
"Xidmətlərə uyğun marka və model" bölməsində "Standarta qaytar" düyməsi mövcuddur. Bu düymə yalnız marka/model kataloquna aid olur; paket aktivliyi, xidmət istiqamətləri və ya digər tənzimləmələrə təsir etmir.

### Priority
**Could**

### Acceptance Criteria
- **Given** admin bir neçə marka silib və yeni marka əlavə edib,  
  **When** "Standarta qaytar" düyməsinə basır və təsdiq edir,  **Then** kataloq ilkin seed məlumatlarına (Amsoil, Bardahl, MANN-FILTER və s.) bərpa olunur.

- **Given** "Standarta qaytar" əməliyyatı baş tutub,  
  **When** admin səhifəni yeniləyir,  **Then** bərpa olunmuş məlumatlar saxlanılıb qalır.

- **Given** admin "Standarta qaytar"a basır,  
  **When** təsdiq dialogu açılır,  **Then** admin "İmtina" seçə bilər və heç bir dəyişiklik baş vermir.

---

## US-CAT-09 — Kataloqda axtarış və sürətli naviqasiya

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, kataloqdakı kateqoriya və xidmətləri ad üzrə axtara bilim,  
**ki**, onlarla başlıq arasında vaxt itirmədən lazım olanı tapım.

### Description
Kataloq və tənzimləmə bölmələrində başlıqların sayı çoxdur (23 kateqoriya, 40-a yaxın paket sətri, 14 alqı-satqı maddəsi). Axtarış sahəsi yazdıqca real-time filtrləmə aparır və uyğun nəticə olmadıqda boş vəziyyət mesajı göstərilir.

### Priority
**Should**

### Acceptance Criteria
- **Given** admin kataloq səhifəsindədir,  
  **When** axtarış sahəsinə "filtr" yazır,  
  **Then** yalnız adında "filtr" olan sətirlər görünür, qalanlar gizlənir.

- **Given** axtarışa uyğun nəticə yoxdur,  
  **When** filtrləmə tamamlanır,  
  **Then** "Nəticə tapılmadı" mesajı göstərilir.

- **Given** admin axtarış sahəsini təmizləyir,  
  **When** sahə boşalır,  
  **Then** bütün siyahı ilkin ardıcıllıqla bərpa olunur.

- **Given** axtarış böyük/kiçik hərflə yazılıb,  
  **When** filtr işləyir,  
  **Then** nəticə hərf registrindən asılı olmur.

---

## US-CAT-10 — Kataloqun slot yaratma axını ilə uzlaşması

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, kataloqda deaktiv etdiyim xidmət və paketlər slot yaratma ekranında da avtomatik gizlənsin,  
**ki**, təklif etmədiyim xidmət üçün səhvən slot açılmasın.

### Description
Slot generatoru xidmət növü seçimini kataloqdakı aktiv istiqamətlərdən götürür. Kataloqda bir istiqamət və ya paket bağlananda generatorun seçim siyahısı dərhal yenilənməlidir. Artıq yaradılmış slotlar avtomatik silinmir, lakin xəbərdarlıq göstərilir.

### Priority
**Must**

### Acceptance Criteria
- **Given** "Yoxlanış" istiqaməti kataloqda deaktivdir,  
  **When** admin slot generatorunu açır,  
  **Then** xidmət növü siyahısında "Yoxlanış" seçimi yoxdur.

- **Given** Hyper Extra paketi deaktivdir,  
  **When** admin dövri qulluq slotu yaradır,  
  **Then** paket seçimi mümkün deyil.

- **Given** deaktiv edilən istiqamətdə gələcək tarixli slotlar var,  
  **When** admin kataloqda həmin istiqaməti bağlayır,  
  **Then** mövcud slotlara toxunulmur, lakin admin xəbərdarlıq mesajı görür.

---

## US-CAT-11 — "Xidmət tamamlanarkən" kataloqdan material seçimi

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, rezervasiyanı tamamlayarkən istifadə etdiyim material və markaları kataloqdan seçim kimi görüm,  
**ki**, əl ilə yazmaqdan yaranan səhvlər aradan qalxsın və hesabat dəqiq olsun.

### Description
"Tamamla" dialoqundakı material seçicisi (ProductPicker) marka/model kataloqundan qidalanır. Xidmət növünə uyğun kateqoriyanın markaları göstərilir; yağ kateqoriyalarında ad + seriya + özüllük birlikdə görünür və vahid avtomatik gəlir.

### Priority
**Must**

### Acceptance Criteria
- **Given** rezervasiya "Mühərrik yağı dəyişimi" xidmətinə aiddir,  
  **When** admin "Tamamla" dialoqunda material seçicisini açır,  
  **Then** yalnız mühərrik yağı kateqoriyasının markaları göstərilir.

- **Given** kataloqda yeni marka əlavə olunub,  
  **When** admin dialoqu yenidən açır,  
  **Then** yeni marka seçim siyahısında dərhal görünür.

- **Given** seçilən materialın vahidi "litr"dir,  
  **When** admin miqdar daxil edir,  
  **Then** vahid avtomatik "litr" kimi göstərilir və dəyişdirilə bilməz.

- **Given** kataloqda heç bir marka yoxdur,  
  **When** seçici açılır,  
  **Then** boş vəziyyət mesajı və kataloqa keçid təklifi göstərilir.

---

## US-CAT-12 — Kataloq başlıqlarının AZ/EN dil dəstəyi

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, kataloq başlıqları panelin seçilmiş dilinə uyğun göstərilsin,  
**ki**, komandamın müxtəlif dildə işləyən üzvləri eyni məlumatı anlasın.

### Description
Panelin dil seçimi (AZ/EN) kataloqun bütün statik başlıqlarına tətbiq olunur. Admin tərəfindən əlavə edilən marka/model adları tərcümə olunmur və olduğu kimi göstərilir.

### Priority
**Should**

### Acceptance Criteria
- **Given** panel dili EN-dir,  
  **When** admin kataloqu açır,  
  **Then** kateqoriya adları ingiliscə ("Routine Care", "Trade") göstərilir.

- **Given** admin dili AZ-a keçirir,  
  **When** səhifə yenilənmədən dil dəyişir,  
  **Then** bütün başlıqlar dərhal Azərbaycan dilinə keçir.

- **Given** admin "Brembo P 85 020" markasını əlavə edib,  
  **When** dil dəyişir,  
  **Then** həmin ad dəyişmədən qalır.

---

## US-CAT-13 — Kataloq məlumatlarının buludda saxlanması

### Story
**Kimi** servis administratoru,  
**istəyirəm** ki, kataloq tənzimləmələrim yalnız brauzerdə deyil, buludda saxlanılsın,  
**ki**, başqa cihazdan girdikdə və ya brauzer yaddaşı təmizləndikdə məlumat itməsin.

### Description
Hazırda kataloq `localStorage`-dadır. Bulud persistence-inə keçiddə hər dəyişiklik serverə yazılmalı, səhifə açılanda serverdən oxunmalı və oflayn halda son bilinən vəziyyət göstərilməlidir.

### Priority
**Should**

### Acceptance Criteria
- **Given** admin A cihazında paket qiymətini dəyişir,  
  **When** B cihazında panelə daxil olur,  
  **Then** yenilənmiş qiymət görünür.

- **Given** brauzer yaddaşı təmizlənib,  
  **When** admin panelə yenidən daxil olur,  
  **Then** kataloq buluddan bərpa olunur.

- **Given** serverə yazma alınmır,  
  **When** admin dəyişiklik edir,  
  **Then** xəta mesajı göstərilir və dəyişiklik itmiş kimi göstərilmir.

- **Given** iki admin eyni sətri eyni vaxtda dəyişir,  
  **When** ikinci yazma gəlir,  
  **Then** son yazma qüvvədə qalır və digər admin yenilənmiş dəyəri görür.

---

## Ümumi qeydlər

- Bütün kataloq məlumatları hazırda `localStorage` vasitəsilə saxlanılır (bax US-CAT-13).
- "Xidmət tamamlanarkən" (Complete Service) axını kataloqdan gələn marka/model seçimlərinə əsaslanır; buna görə də kataloqun doğru tutulması rezervasiya sonlandırma və hesabat üçün kritikdir.
- Paket qiymətləri və aktivlikləri yalnız admin panelindən idarə olunur; müştəri interfeysində bu məlumatlar read-only görünür.

---

*Son yenilənmə: 2026-09-09*
