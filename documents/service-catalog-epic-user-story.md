# Xidmət Kataloqu — Əhatəli User Story (Epic)

## Story

**Kimi** servis administratoru,
**İstəyirəm** "Xidmətlər" bölməsindən bütün xidmət kataloqunu — xidmət istiqamətlərini, Hyper Extra paketini, fərdi dövri qulluq xidmətlərini, Alqı-Satqı yoxlanış siyahısını və hər xidmətə uyğun marka/model/yağ kataloqunu — bir yerdən idarə etmək,
**Ki** müştərilərə təklif olunan xidmətlər həmişə aktual, qiymətləri düzgün və xidmət tamamlanarkən istifadə olunan materiallar hazır siyahı kimi əlimdə olsun.

## Description

"Xidmətlər" bölməsi servisin təklif etdiyi bütün xidmətlərin vahid idarəetmə mərkəzidir. Administrator buradan dörd xidmət istiqamətini (Dövri Qulluq, Təmir Xidməti, Yoxlanış, Alqı-Satqı) aktiv/deaktiv edir, Dövri Qulluq altında Hyper Extra paketinin qiymətini və daxildəki xidmətləri (DƏYİŞDİRMƏ, ƏLAVƏ ETMƏ, YOXLANIŞ VƏ DİAQNOZ qrupları) idarə edir, fərdi dövri qulluq xidmətlərinin tier qiymətlərini müəyyənləşdirir, Alqı-Satqı üçün 14 yoxlanış başlığını açıb-bağlayır və paket qiymətini təyin edir. Bundan əlavə, "Xidmətlərə uyğun marka və model" kataloqu vasitəsilə hər xidmət üçün istifadə olunan materiallar (yağ, filtr və s.) ad, seriya, ölkə, qiymət, vahid və özüllük məlumatları ilə saxlanılır və xidmət tamamlanarkən seçim siyahısı kimi çıxır. Bütün dəyişikliklər dərhal tətbiq olunur, AZ/EN dillərində göstərilir və standart vəziyyətə qaytarmaq mümkündür.

**Priority:** Must

## Acceptance Criteria

### 1. Xidmət istiqamətlərinin idarə edilməsi

- **Given** administrator "Xidmətlər" səhifəsindədir, **When** səhifə yüklənir, **Then** 4 xidmət istiqaməti kartı göstərilir: Dövri Qulluq, Təmir Xidməti, Yoxlanış, Alqı-Satqı — hər biri ikon, ad və təsvir ilə.
- **Given** açıla bilməyən istiqamət kartı (Təmir, Yoxlanış), **When** administrator switch-i dəyişir, **Then** istiqamət dərhal aktiv/deaktiv olur və status nişanı ("Aktiv"/"Deaktiv") yenilənir.
- **Given** Dövri Qulluq kartı, **When** administrator karta klikləyir, **Then** detal səhifəsi açılır və geri düyməsi ilə siyahıya qayıtmaq olur.

### 2. Hyper Extra paketi

- **Given** Dövri Qulluq → "Paketlər" tab-ı, **When** səhifə açılır, **Then** yeganə paket kimi Hyper Extra göstərilir.
- **Given** Hyper Extra kartı, **When** administrator paket qiymətini dəyişir, **Then** yeni qiymət yadda saxlanılır və rezervasiya axınında istifadə olunur.
- **Given** paketin daxildəki xidmətləri üç qrupda (DƏYİŞDİRMƏ, ƏLAVƏ ETMƏ, YOXLANIŞ VƏ DİAQNOZ), **When** administrator istənilən xidməti açır/bağlayır, **Then** dəyişiklik dərhal əks olunur və paketə daxil olan xidmət sayı yenilənir.
- **When** administrator xidmət saylarını (məsələn, neçə dəfə daxildir) dəyişir, **Then** yeni say yadda saxlanılır.

### 3. Fərdi dövri qulluq xidmətləri

- **Given** Dövri Qulluq → "Fərdi xidmətlər" tab-ı, **When** səhifə açılır, **Then** 15 standart xidmət müəyyən ardıcıllıqla, hər birinin qarşısında 3 simvollu kodu ilə göstərilir (məsələn, Mühərrik yağı və filtri dəyişimi, Hava filtri dəyişimi, …, Təkərlərin dəyişimi).
- **When** administrator fərdi xidmətin tier qiymətlərini dəyişir, **Then** qiymətlər yadda saxlanılır və qiymətləndirmədə istifadə olunur.

### 4. Alqı-Satqı yoxlanış siyahısı

- **Given** Alqı-Satqı kartı açılır, **When** səhifə yüklənir, **Then** Dövri Qulluq ilə eyni dizayn məntiqində iki sütunlu görünüş göstərilir: solda 14 yoxlanış başlığı, sağda Alqı-Satqı paket kartı.
- **When** administrator istənilən yoxlanış başlığını switch ilə aktiv/deaktiv edir, **Then** status dərhal yadda saxlanılır və sifariş axınında yalnız aktiv başlıqlar təklif olunur.
- **When** administrator paketin ümumi qiymətini dəyişir, **Then** yeni qiymət yadda saxlanılır.

### 5. Xidmətə uyğun marka/model kataloqu

- **Given** "Xidmətlərə uyğun marka və model" bölməsi, **When** administrator xidmət kartını açır, **Then** həmin xidmət üçün marka/model siyahısı (ad, seriya, ölkə, qiymət, vahid) göstərilir və redaktə oluna bilir.
- **When** administrator axtarış sahəsinə yazır, **Then** kateqoriyalar AZ və EN adlarına görə süzülür.
- **Given** yağ kateqoriyası (mühərrik/transmissiya yağı), **When** administrator yeni yağ əlavə edir, **Then** Ad, Seriya və Özüllük sahələri məcburidir; boş buraxılanda xəta mesajı göstərilir və əlavə edilmir.
- **When** özüllük seçilir, **Then** çoxseçimli siyahıdan (0W30, 5W30 və s.) bir neçə dəyər seçilə bilir.
- **When** administrator istənilən qeydi silir və ya dəyişir, **Then** dəyişiklik dərhal yadda saxlanılır.
- **Given** xidmət tamamlanır, **When** "Marka / model" seçimi açılır, **Then** kataloqa əlavə olunmuş qeydlər siyahı kimi çıxır.

### 6. Ümumi davranış

- **Given** istənilən dəyişiklik, **When** səhifə yenilənir, **Then** bütün məlumatlar saxlanılmış vəziyyətdə qalır.
- **When** administrator "Standarta qaytar" düyməsini basır, **Then** kataloq ilkin standart məlumatlarla əvəz olunur.
- **Given** interfeys dili AZ və ya EN, **When** dil dəyişir, **Then** bütün başlıqlar, düymələr və mesajlar seçilmiş dildə göstərilir.
- **Given** slot yaradılır, **When** administrator slot üçün xidmət seçir, **Then** yalnız aktiv istiqamətlər və aktiv xidmətlər təklif olunur — kataloqla slot idarəetməsi tam uzlaşır.

## Qeyd

Hazırda kataloq məlumatları localStorage-da saxlanılır. Lovable Cloud keçidində persistence ilə bağlı kriteriyalar yenilənməlidir (realtime sinxronizasiya, çoxistifadəçili təhlükəsizlik).
