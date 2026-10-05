# Xidmət kataloqu — user story-lər və acceptance criteria

## Məqsəd
"Xidmətlər" (Service Catalog) bölməsinin bütün funksionallığı üçün product-ready user story-lər, qısa təsvirlər (description) və test edilə bilən acceptance criteria-lar hazırlamaq.

## Hədəf auditoriya
Servis administratoru / product owner-ə yönəlikdir; hazırkı ekran və data modelinə uyğun yazılacaq.

## Əhatə dairəsi

1. Xidmət istiqamətlərini aktiv/deaktiv etmək  
   (Dövri Qulluq, Təmir Xidməti, Yoxlanış, Alqı-Satqı)
2. Dövri Qulluq / Hyper Extra paketini idarə etmək  
   (paket qiyməti, daxildəki xidmətlərin açılıb-bağlanması, saylar)
3. Alqı-Satqı yoxlanış siyahısını idarə etmək  
   (14 yoxlanış başlığı, aktiv/deaktiv, paket qiyməti)
4. Xidmətə uyğun marka/model kataloqu  
   (yağ, filtr və s. əşyalar üçün ad, seriya, ölkə, qiymət, vahid, özüllük)

## Format

Hər user story üçün:

- **Story** — Kimi / İstəyirəm / Ki… (INVEST prinsipi ilə)
- **Description** — 2-4 cümləlik kontekst
- **Acceptance Criteria** — Given / When / Then strukturunda, test edilə bilən maddələr
- **Priority** — Must / Should / Could

## Çıxış faylı

`documents/service-catalog-user-stories.md`

## Plan

1. Hazırkı ekran və data modellərini (service-categories, service-packages, maintenance-catalog, trade services) yenidən nəzərdən keçirmək.
2. Hər bir funksional qrupla bağlı user story-ləri müəyyənləşdirmək.
3. Acceptance criteria-ları yazmaq — UI davranışı, validasiya və persistence əhatə olunmaqla.
4. Faylı `documents/` qovluğuna yazmaq və istifadəçiyə təqdim etmək.

## Qeyd

Bu task yalnız sənədləşdirmədir; kod dəyişikliyi nəzərdə tutulmur.
