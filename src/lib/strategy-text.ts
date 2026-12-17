import { language } from "./strategy-model";
const labels = {
  amendment: "Huquqiy izoh|Правовая справка|Legal note",
  links:
    "Qo‘shimcha rasmiy havolalar (har satrda bitta)|Дополнительные официальные ссылки (по одной в строке)|Additional official links (one per line)",
  cancel: "Bekor qilish|Отменить|Cancel",
  name: "Strategiyalar|Стратегии|Strategies",
  intro:
    "Suv xo‘jaligi bo‘yicha hujjatlar, maqsadlar va tasdiqlangan natijalar|Документы, цели и подтверждённые результаты водного хозяйства|Water policy documents, targets and verified outcomes",
  home: "Bosh sahifa|Главная|Home",
  search:
    "Hujjat yoki maqsadni izlash|Поиск документа или цели|Search documents or goals",
  all: "Barchasi|Все|All",
  timeline: "Xronologiya|Хронология|Timeline",
  active: "Hujjat kuchda|Документ действует|Act in force",
  partial: "Qisman kuchda|Частично действует|Partially in force",
  repealed: "Kuchini yo‘qotgan|Утратил силу|Repealed",
  ended: "Reja davri tugagan|Плановый период завершён|Planning period ended",
  history:
    "Tarixiy maqsadlar. PF-21 asosida 17.02.2026 dan kuchini yo‘qotgan.|Исторические цели. Утратили силу с 17.02.2026 по PF-21.|Historical goals repealed on 17 February 2026 by PF-21.",
  note: "1 va 18-bandlar, 1–4-ilovalar bekor qilingan.|Отменены пункты 1 и 18 и приложения 1–4.|Clauses 1 and 18 and Annexes 1–4 repealed.",
  number: "Hujjat raqami|Номер документа|Act number",
  date: "Qabul qilingan sana|Дата принятия|Adoption date",
  revisionDate:
    "Lex.uz tahriri yoki kuchga kirish sanasi|Редакция или вступление в силу по Lex.uz|Lex.uz revision or effective date",
  period: "Davr|Период|Period",
  checked: "Oxirgi tekshiruv|Последняя проверка|Last checked",
  status: "Huquqiy holat|Правовой статус|Legal status",
  original: "Asl til|Язык оригинала|Original language",
  official: "Rasmiy tarjima|Официальный перевод|Official translation",
  independent: "Mustaqil tarjima|Неофициальный перевод|Independent translation",
  translation: "Tarjima turi|Тип перевода|Translation type",
  summary:
    "Suv xo‘jaligi maqsadlari|Цели водного хозяйства|Water management goals",
  clause: "Bandlar va ilovalar|Пункты и приложения|Clauses and annexes",
  source: "Rasmiy manba|Официальный источник|Official source",
  missing: "Ma’lumot mavjud emas|Нет данных|Data unavailable",
  goals: "Ijro monitoringi|Мониторинг исполнения|Implementation monitoring",
  label: "Ko‘rsatkich|Показатель|Indicator",
  base: "Boshlang‘ich|Исходное|Baseline",
  target: "Reja|План|Target",
  actual: "Tasdiqlangan natija|Подтверждённый результат|Verified result",
  unit: "Birlik|Единица|Unit",
  year: "Reja yili|Год цели|Target year",
  report: "Hisobot davri|Отчётный период|Reporting period",
  progress: "Bajarilish|Выполнение|Progress",
  graph:
    "Boshlang‘ich qiymat va reja|Исходные значения и цели|Baseline and target",
  explain:
    "Har satrning shkalasi alohida. Foiz faqat bir xil davr, birlik va usuldagi tasdiqlangan o‘zgarish uchun hisoblanadi.|У каждой строки своя шкала. Процент рассчитывается только для подтверждённых изменений за тот же период при совпадении единиц и методики.|Each row has its own scale. Progress uses verified changes with matching period, units and methodology only.",
  country: "O‘zbekiston bo‘yicha|Весь Узбекистан|Nationwide",
  regions: "Hududlar|Регионы|Regions",
  reforms: "Bog‘liq islohotlar|Связанные реформы|Related reforms",
  metric: "Statistika|Статистика|Statistics",
  docs: "Hujjatlar|Документы|Documents",
  map: "Xarita|Карта|Map",
  analytics: "Analitika|Аналитика|Analytics",
  title: "To‘liq nomi|Полное название|Full title",
  id: "URL identifikatori|Идентификатор URL|URL slug",
  add: "Strategiya qo‘shish|Добавить стратегию|Add strategy",
  addGoal: "Maqsad qo‘shish|Добавить цель|Add goal",
  remove: "Maqsadni olib tashlash|Убрать цель|Remove goal",
  save: "Saqlash|Сохранить|Save",
  verify: "Tekshirish|Проверить|Verify",
  publish: "Nashr qilish|Опубликовать|Publish",
  archive: "Arxivlash|Архивировать|Archive",
  restore:
    "Oldingi versiyani qoralamaga tiklash|Восстановить прошлую версию в черновик|Restore previous version as draft",
  preview: "Oldindan ko‘rish|Предпросмотр|Preview",
  draft: "Qoralama|Черновик|Draft",
  verified: "Tekshirilgan|Проверено|Verified",
  published: "Nashr qilingan|Опубликовано|Published",
  archived: "Arxivda|В архиве|Archived",
  evidence: "Natija manbasi|Источник результата|Result source",
  confirmed:
    "Rasmiy natijani tekshirdim|Официальный результат проверен|I verified the official result",
  comparable:
    "Davr, hudud, birlik va usul mos|Период, регион, единица и методика совпадают|Matching period, area, unit and method",
  error:
    "Maydonlar, manba, sana va versiyani tekshiring.|Проверьте поля, источник, дату и версию.|Check fields, source, dates and revision.",
  pending: "Tekshiruv kutilmoqda|Ожидают проверки|Pending review",
  wait: "Yuklanmoqda…|Загрузка…|Loading…",
  retry: "Qayta urinish|Повторить|Retry",
  hint: "Hudud belgilanmasa, butun respublika. Davr YYYY–YYYY, hisobot YYYY yoki YYYY-MM-DD. Bo‘sh qiymat noma’lum.|Без региона — вся страна. Период YYYY–YYYY, отчёт YYYY или YYYY-MM-DD. Пустое поле означает отсутствие данных.|No region means nationwide. Period YYYY–YYYY, report YYYY or YYYY-MM-DD. Leave unknown values blank.",
};
export function words(l: string) {
  const i = { uz: 0, ru: 1, en: 2 }[language(l)];
  return (k: keyof typeof labels) => labels[k].split("|")[i];
}
