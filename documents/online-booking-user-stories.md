# Onlayn rezervasiya (Slot idarəetmə) — User Story-lər

Bu sənəd "Onlayn rezervasiya" bölməsinin bütün funksionallığını product-ready user story,
description, priority və Given/When/Then acceptance criteria formatında əhatə edir.

Rollar:
- **Servis admini** — slotları yaradan və idarə edən istifadəçi
- **Operator** — telefon/walk-in rezervasiyalarını qeyd edən işçi
- **Müştəri** — mobil tətbiqdən rezervasiya edən son istifadəçi

---

## US-SLOT-01 — Xidmət və tarix üzrə slotlara baxmaq
**Priority:** Must

**Story**
Servis admini kimi, xidmət növü və tarix seçib həmin günün bütün vaxt intervallarını görmək istəyirəm ki,
günün yükünü bir baxışda qiymətləndirə bilim.

**Description**
Yuxarıda xidmət istiqamətləri (Dövri Qulluq, Təmir, Yoxlanış, Alqı-Satqı) tab-larla seçilir.
Dövri Qulluq seçiləndə əlavə alt-tab-lar (Hyper Extra paketi və fərdi xidmətlər) görünür.
Tarix zolağı ilə gün dəyişdirilir və cədvəldə həmin günün slotları saat ardıcıllığı ilə sıralanır.

**Acceptance Criteria**
- Given istifadəçi Onlayn rezervasiya səhifəsindədir, When səhifə açılır, Then bugünkü tarix və ilk xidmət istiqaməti default seçilir.
- Given xidmət "Dövri Qulluq"-dur, When tab seçilir, Then Hyper Extra paketi birinci, fərdi xidmətlər əlifba sırası ilə sonra göstərilir.
- Given seçilmiş gün və xidmət üzrə slot yoxdur, When cədvəl render olunur, Then "Slot tapılmadı" boş vəziyyət mesajı və Slot Yarat təklifi görünür.
- Given slotlar mövcuddur, When cədvəl yüklənir, Then hər sətir başlanğıc saatına görə artan sıra ilə düzülür.
- Given xidmət tab-ının üzərinə kursor gətirilir, When tooltip açılır, Then həmin xidmət üzrə slot əhatəsi (neçə gün / neçə slot) göstərilir.

---

## US-SLOT-02 — Slot generatoru ilə toplu slot yaratmaq
**Priority:** Must

**Story**
Servis admini kimi, tarix aralığı, iş saatları və interval müddəti verib slotları avtomatik yaratmaq istəyirəm ki,
hər günü əl ilə doldurmayım.

**Description**
Slot Yarat paneli xidmət seçimi, tarix aralığı, iş saatı başlanğıc/bitiş, interval müddəti,
nahar fasiləsi, eyni vaxtda tutum və rezervasiya növü sahələrindən ibarətdir.

**Acceptance Criteria**
- Given bütün məcburi sahələr doldurulub, When "Yarat" basılır, Then aralıqdakı hər gün üçün interval müddətinə uyğun slotlar yaradılır.
- Given nahar fasiləsi aktivdir, When slotlar yaradılır, Then fasilə aralığına düşən vaxt intervalları yaradılmır.
- Given eyni tarix/saat/xidmət üçün slot artıq var, When generator işə düşür, Then həmin slot təkrar yaradılmır və nəticədə "yeniləndi/ötürüldü" sayı göstərilir.
- Given bitmə tarixi başlanğıc tarixindən əvvəldir, When "Yarat" basılır, Then validasiya xətası göstərilir və heç nə yaradılmır.
- Given generator uğurla tamamlanır, When nəticə göstərilir, Then yaradılan, yenilənən və ötürülən slotların sayı toast ilə bildirilir.

---

## US-SLOT-03 — Həftəsonu üçün ayrı qrafik təyin etmək
**Priority:** Should

**Story**
Servis admini kimi, şənbə və bazar günləri üçün ayrı iş saatı, tutum və rezervasiya növü təyin etmək istəyirəm ki,
həftəsonu real iş rejimi əks olunsun.

**Acceptance Criteria**
- Given həftəsonu ayarı aktivdir, When şənbə/bazar bağlı işarələnib, Then həmin günlər üçün slot yaradılmır.
- Given həftəsonu üçün fərqli saat aralığı verilib, When slotlar yaradılır, Then şənbə/bazar slotları həmin aralıqda olur.
- Given həftəsonu tutumu boş buraxılıb, When slotlar yaradılır, Then əsas tutum dəyəri tətbiq olunur.
- Given həftəsonu üçün ayrıca rezervasiya növü seçilib, When slotlar yaradılır, Then həftəsonu slotlarının növü həmin seçimə bərabər olur.

---

## US-SLOT-04 — Ani və Təsdiqli rezervasiya növünü təyin etmək
**Priority:** Must

**Story**
Servis admini kimi, hər slotun ani (instant) yoxsa təsdiq tələb edən (approval) olduğunu təyin etmək istəyirəm ki,
bəzi saatlarda sifarişi əl ilə nəzərdən keçirə bilim.

**Description**
Ani rezervasiyada müştərinin sorğusu dərhal təsdiqlənir; Təsdiqlidə sorğu gözləyən siyahısına düşür.
Cədvəldə "Rezervasiyanın növü" sütunu bu dəyəri göstərir: Ani — mavi, Təsdiqli — çəhrayı nişan.

**Acceptance Criteria**
- Given generatorda "Ani" seçilib, When slotlar yaradılır, Then həmin slotların növü cədvəldə "Ani bron" göstərilir.
- Given generatorda "Təsdiqli" seçilib, When müştəri rezervasiya göndərir, Then sifariş "Gözləyən" statusunda yaranır.
- Given slot "Ani"-dir, When müştəri rezervasiya göndərir, Then sifariş dərhal təsdiqlənmiş kimi yaranır.
- Given mövcud slotlar generatorla yenidən yaradılır, When növ dəyişdirilib, Then mövcud slotların növü də yenilənir.

---

## US-SLOT-05 — Slot tutumunu dəyişmək
**Priority:** Must

**Story**
Servis admini kimi, bir slotun eyni vaxtda qəbul edə biləcəyi avtomobil sayını artırıb-azaltmaq istəyirəm ki,
usta sayına uyğun yük planlaya bilim.

**Acceptance Criteria**
- Given slotun tutumu 50-dən azdır, When "+" basılır, Then tutum 1 vahid artır və uğur mesajı göstərilir.
- Given tutum 50-dir, When "+" basılır, Then "Maksimum tutum 50-dir" xətası göstərilir və dəyər dəyişmir.
- Given slotda 3 rezervasiya var, When tutum 3-dən aşağı salınmağa çalışılır, Then əməliyyat rədd edilir və izahlı xəta göstərilir.
- Given tutum dəyişir, When cədvəl yenilənir, Then "dolu/boş" göstəricisi (məsələn 2/5) dərhal yenilənir.

---

## US-SLOT-06 — Slotu və ya bütün günü bağlamaq/açmaq
**Priority:** Must

**Story**
Servis admini kimi, ayrıca saatı və ya bütün günü bağlamaq istəyirəm ki,
bayram, texniki fasilə və ya işçi çatışmazlığı zamanı yeni sifariş qəbul edilməsin.

**Acceptance Criteria**
- Given slot açıqdır və rezervasiyası yoxdur, When "Bağla" basılır, Then slot bağlı statusa keçir və yeni rezervasiya qəbul etmir.
- Given slotda ən azı bir rezervasiya var, When "Bağla" basılır, Then əməliyyat rədd edilir və "Rezervasiyası olan slotu bağlamaq olmaz" xətası göstərilir.
- Given günün bütün slotları açıqdır, When "Günü bağla" basılır, Then rezervasiyası olmayan bütün slotlar bağlanır və neçə saatın yeniləndiyi bildirilir.
- Given gün tam bağlıdır, When düymə yenidən basılır, Then bütün slotlar yenidən açılır.

---

## US-SLOT-07 — Əl ilə rezervasiya yaratmaq
**Priority:** Must

**Story**
Operator kimi, telefonla və ya yerində müraciət edən müştərini slota əl ilə yazmaq istəyirəm ki,
onlayn olmayan sifarişlər də sistemdə görünsün.

**Description**
Dialoqda müştəri adı, mobil nömrə, gəliş kanalı (tətbiq/telefon/yerində), slot seçimi,
avtomobil nömrəsi, marka-model və istəyə bağlı qeyd sahələri var.

**Acceptance Criteria**
- Given ad 3 hərfdən azdır və ya rəqəm daxil edilir, When forma göndərilir, Then sahə altında qırmızı xəta göstərilir və rəqəmlər avtomatik silinir.
- Given nömrə "+994 XX XXX XX XX" formatına uyğun deyil, When forma göndərilir, Then format xətası göstərilir.
- Given bütün sahələr düzgündür, When "Rezervasiyanı təsdiqlə" basılır, Then rezervasiya seçilmiş slota təsdiqlənmiş statusda yazılır və toast göstərilir.
- Given slot dolub və ya bağlanıb, When forma göndərilir, Then "Slot bağlıdır və ya tutum dolub" xətası göstərilir.
- Given dialoq açılır, When slot seçimi siyahısı göstərilir, Then yalnız həmin günün açıq və yeri olan slotları görünür.
- Given qeyd 500 simvoldan uzundur, When forma göndərilir, Then uzunluq xətası göstərilir.

---

## US-SLOT-08 — Slotdakı rezervasiyaların detalına baxmaq
**Priority:** Must

**Story**
Servis admini kimi, bir slotun içindəki bütün rezervasiyaları görmək istəyirəm ki,
kimin gələcəyini və hansı avtomobillə olduğunu bilim.

**Acceptance Criteria**
- Given slotda rezervasiya var, When detal dialoqu açılır, Then hər rezervasiya üzrə müştəri adı, nömrə, avtomobil, kanal və status göstərilir.
- Given rezervasiya kodu klikləndikdə, When pəncərə açılır, Then sorğunun yaradıldığı tarix və saat göstərilir.
- Given slotda rezervasiya yoxdur, When dialoq açılır, Then boş vəziyyət mesajı göstərilir.
- Given rezervasiya təsdiqli (approval) növdədir, When detal göstərilir, Then yazışma düyməsi əlçatan olur.

---

## US-SLOT-09 — Təsdiqli rezervasiyada müştəri ilə yazışmaq
**Priority:** Should

**Story**
Servis admini kimi, təsdiq gözləyən rezervasiya üzrə müştəri ilə mesajlaşmaq istəyirəm ki,
təsdiqdən əvvəl dəqiqləşdirici sualları soruşa bilim.

**Description**
Yazışma həm sifarişlər siyahısında, həm də slot cədvəlindəki rezervasiya detalında açılır.
Mesajlar buludda saxlanılır və canlı olaraq yenilənir.

**Acceptance Criteria**
- Given rezervasiya təsdiqli və ya gözləyən statusdadır, When sətirdə yazışma düyməsi basılır, Then həmin rezervasiya kodu üzrə söhbət açılır.
- Given söhbət açıqdır, When mesaj yazılıb Enter basılır, Then mesaj göndərilir və siyahının sonunda görünür.
- Given qarşı tərəf mesaj göndərir, When söhbət açıqdır, Then mesaj səhifə yenilənmədən görünür.
- Given söhbətdə mesaj yoxdur, When dialoq açılır, Then boş vəziyyət mətni göstərilir.
- Given şəbəkə xətası baş verir, When mesaj göndərilir, Then xəta mesajı göstərilir və mətn itmir.
- Given söhbətdə çoxlu mesaj var, When yeni mesaj gəlir, Then siyahı avtomatik aşağı sürüşür.

---

## US-SLOT-10 — Slot əhatəsini (coverage) yoxlamaq
**Priority:** Could

**Story**
Servis admini kimi, hansı xidmət üzrə hansı günlərin slotsuz qaldığını görmək istəyirəm ki,
boşluqları vaxtında dolduram.

**Acceptance Criteria**
- Given xidmət tab-ının üzərinə kursor gətirilir, When tooltip açılır, Then əhatə olunan tarix aralığı və ümumi slot sayı göstərilir.
- Given xidmət üzrə heç bir slot yoxdur, When tooltip açılır, Then "slot yoxdur" mesajı göstərilir.

---

## Qeydlər
- Slot məlumatları hazırda brauzer yaddaşında (localStorage) saxlanılır; yazışma isə buludda saxlanılır.
- Slot məlumatları buluda köçürüləndə US-SLOT-01…08 üçün "bir cihazda yaradılan slot digər cihazda görünür" kriteriyası əlavə olunmalıdır.
- İstifadəçi rolları (admin/operator) hələ ayrılmayıb; rol modeli əlavə olunanda icazə kriteriyaları genişləndirilməlidir.
