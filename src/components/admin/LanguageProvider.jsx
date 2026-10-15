import { createContext, useContext, useEffect, useState } from "react";
const dict = {
  // Sidebar
  "sidebar.brand": { az: "CarCat", en: "CarCat", ru: "CarCat" },
  "sidebar.tagline": { az: "Slot İdarəetməsi", en: "Slot Management", ru: "Управление слотами" },
  "sidebar.dashboard": { az: "Slot idarəetməsi", en: "Slot management", ru: "Управление слотами" },
  "sidebar.slots": { az: "Onlayn rezervasiya", en: "Online reservation", ru: "Онлайн-запись" },
  "sidebar.customers": { az: "Müştərilər", en: "Customers", ru: "Клиенты" },
  "sidebar.vehicles": { az: "Avtomobillər", en: "Vehicles", ru: "Автомобили" },
  "sidebar.reports": { az: "Hesabatlıq", en: "Reports", ru: "Отчёты" },
  "sidebar.settings": { az: "Tənzimləmələr", en: "Settings", ru: "Настройки" },
  "sidebar.catalog": { az: "Xidmətlər", en: "Services", ru: "Услуги" },
  "sidebar.role": { az: "Servis Meneceri", en: "Workshop Manager", ru: "Менеджер сервиса" },
  "sidebar.signout": { az: "Çıxış", en: "Sign out", ru: "Выход" },
  // Header titles
  "page.dashboard.title": { az: "İdarə paneli", en: "Dashboard", ru: "Панель" },
  "page.dashboard.subtitle": {
    az: "Xoş gəldiniz, bu gün baş verənlər budur.",
    en: "Welcome back, here's what's happening today.",
    ru: "С возвращением. Вот что происходит сегодня.",
  },
  "page.settings.title": { az: "Xidmətlər", en: "Services", ru: "Услуги" },
  "page.settings.subtitle": {
    az: "İş sahəsi seçimləri və inteqrasiyalar.",
    en: "Workspace preferences and integrations.",
    ru: "Настройки рабочего пространства и интеграции.",
  },
  // Header controls
  "header.search": {
    az: "Rezerv, VIN, nömrə axtar…",
    en: "Search bookings, VIN, plate…",
    ru: "Поиск записи, VIN, номера…",
  },
  "header.toggleTheme": { az: "Mövzunu dəyişdir", en: "Toggle theme", ru: "Сменить тему" },
  "header.language": { az: "Dil", en: "Language", ru: "Язык" },
  // Stats
  "stats.totalOrders": { az: "Ümumi sifarişlər", en: "Total Orders", ru: "Всего заказов" },
  "stats.activeSlots": { az: "Aktiv slotlar", en: "Active Slots", ru: "Активные слоты" },
  "stats.completedToday": {
    az: "Bu gün tamamlanan",
    en: "Completed Today",
    ru: "Завершено сегодня",
  },
  "stats.rejectedOrders": {
    az: "Rədd edilən sifarişlər",
    en: "Rejected Orders",
    ru: "Отклонённые заказы",
  },
  "stats.todayDelta": { az: "+3 bu gün", en: "+3 today", ru: "+3 сегодня" },
  // Dashboard section
  "dashboard.upcoming": {
    az: "Qarşıdakı rezervlər",
    en: "Upcoming bookings",
    ru: "Ближайшие записи",
  },
  "dashboard.upcomingDesc": {
    az: "Servis tarixinə görə qruplaşdırılıb — slotları idarə etmək üçün açın.",
    en: "Grouped by service date — expand to manage individual slots.",
    ru: "Сгруппировано по дате сервиса — откройте, чтобы управлять слотами.",
  },
  // Bookings — filters
  "filter.placeholder": {
    az: "Müştəri, VIN, nömrə və ya xidmətə görə filtr…",
    en: "Filter by customer, VIN, plate, service…",
    ru: "Фильтр по клиенту, VIN, номеру или услуге…",
  },
  "filter.pending": { az: "Gözləyən", en: "Pending", ru: "Ожидает" },
  "filter.confirmed": { az: "Təsdiqlənmiş", en: "Confirmed", ru: "Подтверждено" },
  "filter.completed": { az: "Tamamlanmış", en: "Completed", ru: "Завершено" },
  "filter.canceled": { az: "Ləğv edilmiş", en: "Canceled", ru: "Отменено" },
  "filter.closed": {
    az: "Tamamlanmış, rədd, ləğv, gəlmədi",
    en: "Completed, rejected, canceled, no-show",
    ru: "Завершено, отклонено, отменено, не пришёл",
  },
  // Booking mode
  "mode.instant": { az: "Ani bron", en: "Instant", ru: "Мгновенная запись" },
  "mode.approval": { az: "Təsdiqli bron", en: "Approval", ru: "С подтверждением" },
  "status.noShow": { az: "Gəlmədi", en: "Didn't come", ru: "Не пришёл" },
  "cancel.reason": { az: "Ləğv səbəbi", en: "Cancel reason", ru: "Причина отмены" },
  "filter.all": { az: "Hamısı", en: "All", ru: "Все" },
  "bookings.empty": {
    az: "Filtrlərə uyğun rezerv yoxdur.",
    en: "No bookings match your filters.",
    ru: "Нет записей по этим фильтрам.",
  },
  "bookings.count.one": { az: "rezerv", en: "booking", ru: "запись" },
  "bookings.count.many": { az: "rezerv", en: "bookings", ru: "записей" },
  // Advanced filters
  "filter.vin": { az: "VIN kodu axtar", en: "Search VIN Code", ru: "Поиск VIN" },
  "filter.plate": { az: "Avtomobil nömrəsi", en: "License plate", ru: "Номер автомобиля" },
  // Vehicle detail dialog
  "vehicle.tab.overview": { az: "Ümumi", en: "Overview", ru: "Общее" },
  "vehicle.tab.history": { az: "Servis tarixçəsi", en: "Service History", ru: "История сервиса" },
  "vehicle.tab.bookings": { az: "Rezervlər", en: "Bookings", ru: "Записи" },
  "vehicle.col.service": { az: "Xidmət adı", en: "Service name", ru: "Название услуги" },
  "vehicle.col.last": { az: "Son servis", en: "Last service", ru: "Последний сервис" },
  "vehicle.col.next": { az: "Növbəti servis", en: "Next service", ru: "Следующий сервис" },
  "vehicle.col.price": { az: "Qiymət", en: "Price", ru: "Цена" },
  "vehicle.col.status": { az: "Status", en: "Status", ru: "Статус" },
  "vehicle.latest": { az: "Sonuncu", en: "Latest", ru: "Последний" },
  "vehicle.notes": { az: "Qeydlər", en: "Notes", ru: "Заметки" },
  "vehicle.brand": { az: "Marka", en: "Brand", ru: "Марка" },
  "vehicle.model": { az: "Model", en: "Model", ru: "Модель" },
  "vehicle.customer": { az: "Müştəri", en: "Customer", ru: "Клиент" },
  "vehicle.phone": { az: "Telefon", en: "Phone", ru: "Телефон" },
  "vehicle.attachments": { az: "Əlavələr", en: "Attachments", ru: "Вложения" },
  "vehicle.noAttachments": { az: "Əlavə yoxdur", en: "No attachments", ru: "Нет вложений" },
  "vehicle.upload": { az: "Fayl yüklə", en: "Upload file", ru: "Загрузить файл" },
  "vehicle.status.completed": { az: "Tamamlandı", en: "Completed", ru: "Завершено" },
  // Service names
  "svc.engineOil": {
    az: "Mühərrik yağı və filter",
    en: "Engine Oil & Filter",
    ru: "Моторное масло и фильтр",
  },
  "svc.engineOil.note": {
    az: "Hibrid mühərrik üçün sintetik yağ istifadə olundu",
    en: "Synthetic oil used for hybrid engine",
    ru: "Для гибрида использовано синтетическое масло",
  },
  "svc.brakeInspection": { az: "Əyləc yoxlanışı", en: "Brake Inspection", ru: "Проверка тормозов" },
  "svc.brakeInspection.note": {
    az: "Əyləc kalodkaları yaxşı vəziyyətdədir",
    en: "Brake pads in good condition",
    ru: "Тормозные колодки в хорошем состоянии",
  },
  "svc.hybridBattery": {
    az: "Hibrid akkumulyator yoxlanışı",
    en: "Hybrid Battery Check",
    ru: "Проверка гибридной батареи",
  },
  "svc.hybridBattery.note": {
    az: "Akkumulyatorun vəziyyəti optimaldır",
    en: "Battery health optimal",
    ru: "Состояние батареи оптимальное",
  },
  "svc.airFilter": {
    az: "Hava filteri dəyişimi",
    en: "Air Filter Replacement",
    ru: "Замена воздушного фильтра",
  },
  "svc.airFilter.note": {
    az: "Salon və mühərrik hava filterləri dəyişildi",
    en: "Cabin and engine air filters replaced",
    ru: "Заменены салонный и воздушный фильтры",
  },
  "svc.tireRotation": { az: "Təkər yerdəyişməsi", en: "Tire Rotation", ru: "Перестановка колёс" },
  "svc.tireRotation.note": {
    az: "Ön və arxa təkərlər yerlərini dəyişdi",
    en: "Rotated front-to-rear",
    ru: "Передние и задние колёса поменяны местами",
  },
  "svc.coolant": { az: "Antifriz dəyişimi", en: "Coolant Change", ru: "Замена антифриза" },
  "svc.coolant.note": {
    az: "Antifriz yenilənmişdir",
    en: "Coolant refilled",
    ru: "Антифриз обновлён",
  },
  "filter.firstName": { az: "Ad", en: "First Name", ru: "Имя" },
  "filter.lastName": { az: "Soyad", en: "Last Name", ru: "Фамилия" },
  "filter.phone": { az: "+994", en: "+994", ru: "+994" },
  "filter.dateFrom": { az: "Başlanğıc tarix", en: "From date", ru: "Дата с" },
  "filter.dateTo": { az: "Son tarix", en: "To date", ru: "Дата по" },
  "filter.today": { az: "Bu gün", en: "Today", ru: "Сегодня" },
  "filter.tomorrow": { az: "Sabah", en: "Tomorrow", ru: "Завтра" },
  "filter.thisWeek": { az: "Bu həftə", en: "This Week", ru: "Эта неделя" },
  "filter.clear": { az: "Təmizlə", en: "Clear", ru: "Очистить" },
  "filter.reset": { az: "Sıfırla", en: "Reset", ru: "Сбросить" },
  "filter.search": { az: "Axtar", en: "Search", ru: "Поиск" },
  // Booking detail
  "detail.bookingId": { az: "Rezerv ID", en: "Booking ID", ru: "ID записи" },
  "detail.service": { az: "Xidmət", en: "Service", ru: "Услуга" },
  "detail.total": { az: "Cəmi", en: "Total", ru: "Итого" },
  "svc.items": { az: "xidmət", en: "services", ru: "услуг" },
  "detail.vehicle": { az: "Avtomobil", en: "Vehicle", ru: "Автомобиль" },
  "detail.vin": { az: "VIN", en: "VIN", ru: "VIN" },
  "detail.plate": { az: "Nömrə", en: "Plate", ru: "Номер" },
  "detail.price": { az: "Təxmini qiymət", en: "Estimated price", ru: "Ориентировочная цена" },
  "arrival.date": { az: "Tarix", en: "Date", ru: "Дата" },
  "arrival.time": { az: "Saat", en: "Time", ru: "Время" },
  "arrival.place": { az: "Məkan", en: "Location", ru: "Место" },
  "arrival.customer": { az: "Müştəri", en: "Customer", ru: "Клиент" },
  "arrival.vin": { az: "Şassi nömrəsi", en: "Chassis number", ru: "Номер шасси" },
  "arrival.contact": { az: "Əlaqə", en: "Contact", ru: "Контакт" },
  "arrival.phone": { az: "Telefon", en: "Phone", ru: "Телефон" },
  "arrival.package": { az: "Paket", en: "Package", ru: "Пакет" },
  "arrival.services": { az: "Xidmətlər", en: "Services", ru: "Услуги" },
  "arrival.issue": { az: "Qeyd", en: "Note", ru: "Заметка" },
  "arrival.price": { az: "Qiymət", en: "Price", ru: "Цена" },
  "arrival.close": { az: "Bağla", en: "Close", ru: "Закрыть" },
  "arrival.mode.approval": { az: "Təsdiqli", en: "Approval", ru: "С подтверждением" },
  "arrival.mode.instant": { az: "Ani", en: "Instant", ru: "Мгновенно" },
  "arrival.status.pending": {
    az: "Təsdiq gözləyir",
    en: "Awaiting confirmation",
    ru: "Ожидает подтверждения",
  },
  "arrival.status.auto": {
    az: "Avtomatik qəbul",
    en: "Accepted automatically",
    ru: "Принято автоматически",
  },
  "action.approve": { az: "Rezervi təsdiqlə", en: "Approve booking", ru: "Подтвердить запись" },
  "action.complete": {
    az: "Tamamlandı kimi işarələ",
    en: "Mark as completed",
    ru: "Отметить выполненным",
  },
  "action.view": { az: "Tam məlumata bax", en: "View full details", ru: "Полные данные" },
  "action.reject": { az: "Rezervi rədd et", en: "Reject booking", ru: "Отклонить запись" },
  // Customer popover
  "customer.contact": { az: "Əlaqə məlumatları", en: "Contact details", ru: "Контакты" },
  "customer.phone": { az: "Mobil nömrə", en: "Mobile number", ru: "Мобильный номер" },
  "customer.email": { az: "E-poçt", en: "Email", ru: "Эл. почта" },
  "customer.whatsapp": {
    az: "WhatsApp-da yaz",
    en: "Message on WhatsApp",
    ru: "Написать в WhatsApp",
  },
  "customer.call": { az: "Zəng et", en: "Call", ru: "Позвонить" },
  // Pending actions
  "act.actions": { az: "Əməliyyatlar", en: "Actions", ru: "Действия" },
  "act.confirm": { az: "Təsdiqlə", en: "Confirm", ru: "Подтвердить" },
  "act.reject": { az: "Rədd et", en: "Reject", ru: "Отклонить" },
  "act.reschedule": { az: "Yenidən planla", en: "Reschedule", ru: "Перенести" },
  "act.cancel": { az: "Ləğv et", en: "Cancel", ru: "Отменить" },
  "act.save": { az: "Yadda saxla", en: "Save", ru: "Сохранить" },
  // Confirm dialog
  "confirm.title": { az: "Rezervi təsdiqlə", en: "Confirm booking", ru: "Подтвердить запись" },
  "confirm.desc": {
    az: "Bu rezerv təsdiqləndikdən sonra müştəriyə bildiriş göndəriləcək.",
    en: "Once confirmed, the customer will be notified.",
    ru: "После подтверждения клиент получит уведомление.",
  },
  "confirm.summary": { az: "Rezerv məlumatları", en: "Booking summary", ru: "Данные записи" },
  "confirm.check1": {
    az: "Tarix və saatın doğru olduğunu yoxladım",
    en: "I verified the date and time are correct",
    ru: "Я проверил, что дата и время верны",
  },
  "confirm.check2": {
    az: "Müştəri və avtomobil məlumatlarını təsdiqləyirəm",
    en: "I confirm the customer and vehicle details",
    ru: "Я подтверждаю данные клиента и автомобиля",
  },
  "confirm.cta": {
    az: "Təsdiqi tamamla",
    en: "Finalize confirmation",
    ru: "Завершить подтверждение",
  },
  // Reject dialog
  "reject.title": { az: "Rezervi rədd et", en: "Reject booking", ru: "Отклонить запись" },
  "reject.desc": {
    az: "Zəhmət olmasa rədd səbəbini seçin.",
    en: "Please select a reason for rejecting.",
    ru: "Выберите причину отклонения.",
  },
  "reject.r1": { az: "Slot artıq tutulub", en: "Slot already taken", ru: "Слот уже занят" },
  "reject.r2": {
    az: "Ehtiyat hissə mövcud deyil",
    en: "Spare parts unavailable",
    ru: "Нет запчастей",
  },
  "reject.r3": {
    az: "Texniki imkan yoxdur",
    en: "No technical capacity",
    ru: "Нет технической возможности",
  },
  "reject.r4": {
    az: "Müştəri əlaqəyə cavab vermir",
    en: "Customer unreachable",
    ru: "Клиент не выходит на связь",
  },
  "reject.r5": {
    az: "Səhv məlumat / dublikat",
    en: "Incorrect info / duplicate",
    ru: "Ошибочные данные / дубликат",
  },
  "reject.other": {
    az: "Digər (əl ilə yaz)",
    en: "Other (write manually)",
    ru: "Другое (написать вручную)",
  },
  "reject.otherPh": { az: "Səbəbi qeyd edin…", en: "Describe the reason…", ru: "Укажите причину…" },
  "reject.cta": { az: "Rədd et", en: "Reject booking", ru: "Отклонить" },
  // Reschedule dialog
  "resch.title": { az: "Rezervi yenidən planla", en: "Reschedule booking", ru: "Перенести запись" },
  "resch.current": { az: "Cari rezerv", en: "Current booking", ru: "Текущая запись" },
  "resch.vehicle": { az: "Avtomobil", en: "Vehicle", ru: "Автомобиль" },
  "resch.customer": { az: "Müştəri", en: "Customer", ru: "Клиент" },
  "resch.curDate": { az: "Cari tarix", en: "Current Date", ru: "Текущая дата" },
  "resch.curTime": { az: "Cari saat", en: "Current Time", ru: "Текущее время" },
  "resch.newDT": { az: "Yeni tarix və saat", en: "New Date & Time", ru: "Новая дата и время" },
  "resch.selDate": { az: "Yeni tarixi seçin", en: "Select New Date", ru: "Выберите новую дату" },
  "resch.selTime": { az: "Saat aralığını seçin", en: "Select Time Slot", ru: "Выберите время" },
  "resch.unavail": {
    az: "Boz slotlar əlçatan deyil",
    en: "Grey slots are unavailable",
    ru: "Серые слоты недоступны",
  },
  "resch.reason": {
    az: "Səbəb (istəyə bağlı)",
    en: "Reason (Optional)",
    ru: "Причина (необязательно)",
  },
  "resch.cta": { az: "Yenidən planla", en: "Reschedule", ru: "Перенести" },
  // Confirmed actions
  "cact.complete": { az: "Tamamla", en: "Complete", ru: "Завершить" },
  "cact.noshow": { az: "Gəlmədi", en: "No show", ru: "Не пришёл" },
  // Complete dialog
  "comp.title": { az: "Xidməti tamamla", en: "Complete Service", ru: "Завершить услугу" },
  "comp.section": {
    az: "Rezerv olunmuş xidmət",
    en: "Booked Service",
    ru: "Забронированная услуга",
  },
  "comp.svcName": { az: "Xidmət adı", en: "Service Name", ru: "Название услуги" },
  "comp.price": { az: "Qiymət (₼)", en: "Price (₼)", ru: "Цена (₼)" },
  "comp.compDate": { az: "Tamamlanma tarixi", en: "Completion Date", ru: "Дата завершения" },
  "comp.nextDate": {
    az: "Növbəti xidmət tarixi",
    en: "Next Service Date",
    ru: "Дата следующего сервиса",
  },
  "comp.curMileage": {
    az: "Cari yürüş (km)",
    en: "Current Mileage (km)",
    ru: "Текущий пробег (км)",
  },
  "comp.nextMileage": {
    az: "Növbəti xidmət yürüşü (km)",
    en: "Next Service Mileage (km)",
    ru: "Пробег следующего сервиса (км)",
  },
  "comp.notes": { az: "Xidmət qeydləri", en: "Service Notes", ru: "Заметки по услуге" },
  "comp.notesPh": {
    az: "Bu xidmət haqqında qeydlər əlavə edin…",
    en: "Add any notes about this service…",
    ru: "Добавьте заметки об этой услуге…",
  },
  "comp.attach": { az: "Əlavələr", en: "Attachments", ru: "Вложения" },
  "comp.optional": { az: "(istəyə bağlı)", en: "(optional)", ru: "(необязательно)" },
  "comp.cta": {
    az: "Tamamlanmış kimi işarələ",
    en: "Mark as Completed",
    ru: "Отметить выполненным",
  },
  // No-show dialog
  "ns.title": { az: "Müştəri gəlmədi", en: "Customer no-show", ru: "Клиент не пришёл" },
  "ns.desc": {
    az: "Zəhmət olmasa səbəbi seçin.",
    en: "Please select a reason.",
    ru: "Выберите причину.",
  },
  "ns.r1": {
    az: "Müştəri xəbərdarlıq etmədən gəlmədi",
    en: "Customer did not arrive without notice",
    ru: "Клиент не приехал без предупреждения",
  },
  "ns.r2": {
    az: "Müştəri gec gəldi və slot itdi",
    en: "Customer arrived too late, slot lost",
    ru: "Клиент опоздал, слот потерян",
  },
  "ns.r3": {
    az: "Müştəri zəngə cavab vermir",
    en: "Customer not answering calls",
    ru: "Клиент не отвечает на звонки",
  },
  "ns.r4": {
    az: "Müştəri ləğv etdi (gec)",
    en: "Customer canceled (late)",
    ru: "Клиент отменил (поздно)",
  },
  "ns.r5": {
    az: "Səhv əlaqə məlumatları",
    en: "Incorrect contact details",
    ru: "Неверные контактные данные",
  },
  "ns.other": {
    az: "Digər (əl ilə yaz)",
    en: "Other (write manually)",
    ru: "Другое (написать вручную)",
  },
  "ns.cta": { az: "Gəlmədi kimi qeyd et", en: "Mark as no-show", ru: "Отметить как неявку" },
  // Settings
  "settings.profile.title": { az: "Servis profili", en: "Workshop profile", ru: "Профиль сервиса" },
  "settings.profile.desc": {
    az: "Servisinizin müştərilərə necə göründüyü.",
    en: "How your workshop appears to customers.",
    ru: "Как сервис виден клиентам.",
  },
  "settings.field.name": { az: "Servis adı", en: "Workshop name", ru: "Название сервиса" },
  "settings.field.email": { az: "Əlaqə e-poçtu", en: "Contact email", ru: "Контактная почта" },
  "settings.field.tz": { az: "Saat qurşağı", en: "Time zone", ru: "Часовой пояс" },
  "settings.hours.title": { az: "Həftəlik iş rejimi", en: "Weekly hours", ru: "Недельный режим" },
  "settings.hours.weekday": { az: "Həftə içi", en: "Weekdays", ru: "Будни" },
  "settings.hours.saturday": { az: "Şənbə", en: "Saturday", ru: "Суббота" },
  "settings.hours.sunday": { az: "Bazar", en: "Sunday", ru: "Воскресенье" },
  "settings.hours.start": { az: "Başlama", en: "Start", ru: "Начало" },
  "settings.hours.end": { az: "Bitirmə", en: "End", ru: "Конец" },
  "settings.hours.hour": { az: "Saat", en: "Hour", ru: "Час" },
  "settings.hours.minute": { az: "Dəqiqə", en: "Minute", ru: "Минута" },
  "settings.hours.save": { az: "Yadda saxla", en: "Save", ru: "Сохранить" },
  "settings.about.title": {
    az: "Bizim Servis haqqında",
    en: "About our service",
    ru: "О нашем сервисе",
  },
  "settings.about.desc": {
    az: "Servis adı, sosial şəbəkə və şəkil.",
    en: "Service name, social account and photo.",
    ru: "Название, соцсеть и фото.",
  },
  "settings.about.addPhoto": { az: "Şəkil əlavə et", en: "Add photo", ru: "Добавить фото" },
  "settings.about.photoInfo": {
    az: "Yalnız JPEG, PNG, WebP və GIF. SVG qəbul edilmir.",
    en: "Only JPEG, PNG, WebP and GIF. SVG is not accepted.",
    ru: "Только JPEG, PNG, WebP и GIF. SVG не принимается.",
  },
  "settings.about.save": { az: "Yadda saxla", en: "Save", ru: "Сохранить" },
  "settings.staff.name": { az: "Ad", en: "Name", ru: "Имя" },
  "settings.staff.surname": { az: "Soyad", en: "Surname", ru: "Фамилия" },
  "settings.staff.photo": { az: "Staff şəkli", en: "Staff photo", ru: "Фото сотрудника" },
  "settings.goods.title": {
    az: "Xidmət olunan mallar",
    en: "Serviced goods",
    ru: "Обслуживаемые товары",
  },
  "settings.goods.desc": {
    az: "Müştəri yalnız marka adını görür. Başlıqlar ortaqdır, ad yalnız bu şöbəyə aiddir.",
    en: "The customer sees only the brand name. Headings are shared, the name belongs to this branch.",
    ru: "Клиент видит только название марки. Заголовки общие, имя принадлежит этому филиалу.",
  },
  "settings.goods.add": { az: "Marka əlavə et", en: "Add brand", ru: "Добавить марку" },
  "settings.brands.title": {
    az: "Xidmətlərə uyğun marka və model",
    en: "Brands and models",
    ru: "Марки и модели",
  },
  "settings.brands.desc": {
    az: "Başlıqlar ortaqdır. Hər başlığın altına öz marka və modelinizi əlavə edin.",
    en: "Headings are shared. Add your own brand and model under each heading.",
    ru: "Заголовки общие. Добавляйте свою марку и модель в каждый заголовок.",
  },
  "settings.brands.search": { az: "Xidmət axtar…", en: "Search service…", ru: "Поиск услуги…" },
  "settings.brands.column": { az: "Marka / model", en: "Brand / model", ru: "Марка / модель" },
  "settings.brands.newModel": { az: "Yeni marka / model…", en: "New brand / model…", ru: "Новая марка / модель…" },
  "settings.brands.footer": {
    az: "Bu siyahı şöbənizin məhsullarıdır. Başlıq ortaqdır, məhsul yalnız bu şöbəyə aiddir.",
    en: "These are your branch's products. The heading is shared, the product belongs only to this branch.",
    ru: "Это товары вашего филиала. Заголовок общий, товар принадлежит только этому филиалу.",
  },
  "settings.brands.count": { az: "{n} marka / model", en: "{n} brands / models", ru: "{n} марок / моделей" },
  "settings.brands.oils": { az: "{n} yağ", en: "{n} oils", ru: "{n} масел" },
  "settings.brands.brand": { az: "Marka", en: "Brand", ru: "Марка" },
  "settings.brands.series": { az: "Seriya", en: "Series", ru: "Серия" },
  "settings.brands.viscosity": { az: "Özüllük", en: "Viscosity", ru: "Вязкость" },
  "settings.brands.unit": { az: "Vahid", en: "Unit", ru: "Единица" },
  "settings.brands.addModel": { az: "Marka əlavə et", en: "Add brand", ru: "Добавить марку" },
  "settings.brands.save": { az: "Saxla", en: "Save", ru: "Сохранить" },
  "settings.booking.title": {
    az: "Rezerv seçimləri",
    en: "Booking preferences",
    ru: "Настройки записи",
  },
  "settings.booking.desc": {
    az: "Yeni slotlara tətbiq edilən standart qaydalar.",
    en: "Default rules applied to new slots.",
    ru: "Правила по умолчанию для новых слотов.",
  },
  "settings.toggle.autoConfirm": {
    az: "Doğrulanmış müştəriləri avtomatik təsdiqlə",
    en: "Auto-confirm verified customers",
    ru: "Автоподтверждение проверенных клиентов",
  },
  "settings.toggle.sameDay": {
    az: "Eyni gün rezervlərə icazə ver",
    en: "Allow same-day bookings",
    ru: "Разрешить запись на сегодня",
  },
  "settings.toggle.sms": {
    az: "Slotdan 24 saat əvvəl SMS xatırlatması göndər",
    en: "Send SMS reminders 24h before slot",
    ru: "SMS-напоминание за 24 часа до слота",
  },
  "settings.danger.title": { az: "Təhlükəli zona", en: "Danger zone", ru: "Опасная зона" },
  "settings.danger.desc": {
    az: "Geri qaytarılmaz hesab əməliyyatları.",
    en: "Irreversible account actions.",
    ru: "Необратимые действия с аккаунтом.",
  },
  "settings.danger.reset": {
    az: "İş sahəsi məlumatlarını sıfırla",
    en: "Reset workspace data",
    ru: "Сбросить данные рабочего пространства",
  },
  // Login
  "login.welcome": { az: "Xoş qayıtdınız", en: "Welcome back", ru: "С возвращением" },
  "login.subtitle": {
    az: "Servis slotlarınızı idarə etmək üçün daxil olun.",
    en: "Sign in to manage your service slots.",
    ru: "Войдите, чтобы управлять слотами сервиса.",
  },
  "login.email": { az: "E-poçt", en: "Email", ru: "Эл. почта" },
  "login.password": { az: "Şifrə", en: "Password", ru: "Пароль" },
  "login.forgot": { az: "Unutdunuz?", en: "Forgot?", ru: "Забыли?" },
  "login.submit": { az: "Daxil ol", en: "Sign in", ru: "Войти" },
  "login.noAccount": { az: "Hesabınız yoxdur?", en: "Don't have an account?", ru: "Нет аккаунта?" },
  "login.request": { az: "Giriş tələb et", en: "Request access", ru: "Запросить доступ" },
  "login.footer": {
    az: "© 2026 CarCat · Premium servis planlaşdırması",
    en: "© 2026 CarCat · Premium service scheduling",
    ru: "© 2026 CarCat · Планирование сервиса",
  },
  // Staff auth (carland_auth): login identity, forgot password, own password
  "login.identity": {
    az: "Telefon və ya e-poçt",
    en: "Phone or email",
    ru: "Телефон или эл. почта",
  },
  "forgot.title": { az: "Şifrəni unutdunuz?", en: "Forgot your password?", ru: "Забыли пароль?" },
  "forgot.subtitle": {
    az: "Telefon və ya e-poçt yazın.",
    en: "Enter your phone or email.",
    ru: "Введите телефон или эл. почту.",
  },
  "forgot.send": { az: "Kod göndər", en: "Send code", ru: "Отправить код" },
  "forgot.enterCode": { az: "Kodu daxil edin", en: "Enter the code", ru: "Введите код" },
  "forgot.code": { az: "Kod", en: "Code", ru: "Код" },
  "forgot.confirm": { az: "Təsdiqlə", en: "Confirm", ru: "Подтвердить" },
  "forgot.back": { az: "Girişə qayıt", en: "Back to sign in", ru: "Назад ко входу" },
  "password.new": { az: "Yeni şifrə", en: "New password", ru: "Новый пароль" },
  "password.current": { az: "Köhnə şifrə", en: "Current password", ru: "Старый пароль" },
  "password.save": { az: "Yadda saxla", en: "Save", ru: "Сохранить" },
  "password.update": { az: "Şifrəni yeniləyin", en: "Update password", ru: "Обновите пароль" },
  "password.updateLead": {
    az: "İlk giriş. Birdəfəlik şifrə doldurulub, yeni şifrə yazın.",
    en: "First sign-in. The one-time password is filled in. Enter a new password.",
    ru: "Первый вход. Одноразовый пароль уже вставлен, введите новый.",
  },
};
const LangCtx = createContext({
  lang: "az",
  setLang: () => {},
  t: (k) => k,
});
export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("az");
  useEffect(() => {
    const stored = (typeof window !== "undefined" && localStorage.getItem("lang")) || "az";
    setLangState(stored);
  }, []);
  const setLang = (l) => {
    setLangState(l);
    try {
      localStorage.setItem("lang", l);
    } catch {}
  };
  const t = (key) => dict[key]?.[lang] ?? dict[key]?.en ?? dict[key]?.az ?? key;
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}
export const useLang = () => useContext(LangCtx);
