export const kinds=["decree","order","cabinet","decision","command","strategy","program","project","task","reform","statistics","document","news"]
const labels=`updates|So‘nggi yangiliklar|Последние новости|Latest updates
monitor|Avtomatik monitoring|Автоматический мониторинг|Automatic monitoring
empty|Hozircha e’lon qilingan yangilik yo‘q.|Пока нет опубликованных новостей.|No updates published yet.
none|Mos material topilmadi.|Совпадений нет.|No matching updates.
source|Rasmiy manba|Официальный источник|Official source
kind|Material turi|Тип материала|Type
date|Sana|Дата|Date
year|Yil|Год|Year
region|Hudud|Регион|Region
unknown|Ko‘rsatilmagan|Не указано|Not specified
found|Aniqlangan vaqt|Обнаружено|Detected
auto|Avtomatik nashr|Автопубликация|Automatic publication
editor|Muharrir nashri|Выбор редактора|Published by editor
q|Qidirish|Поиск|Search
all|Barchasi|Все|All
reset|Tozalash|Сбросить|Reset
untranslated|Tarjima tayyor emas. Asl material o‘zbek tilida.|Перевод пока недоступен. Оригинал на узбекском языке.|Translation pending. The original is in Uzbek.
independent|Mustaqil tarjima|Редакционный перевод|Editorial translation
official|Manbadagi tarjima|Перевод источника|Translation by source
open|Asl material|Первоисточник|Read original
decree|Farmon|Указ|Decree
order|Farmoyish|Распоряжение|Directive
cabinet|Vazirlar Mahkamasi qarori|Постановление Кабинета Министров|Cabinet resolution
decision|Qaror|Постановление|Resolution
command|Buyruq|Приказ|Order
strategy|Strategiya|Стратегия|Strategy
program|Dastur|Программа|Programme
project|Loyiha|Проект|Project
task|Topshiriq|Поручение|Instruction
reform|Islohot|Реформа|Reform
statistics|Statistika|Статистика|Statistics
document|Hujjat|Документ|Document
news|Yangilik|Новость|News
stop|Avtonashrni to‘xtatish|Остановить автопубликацию|Stop auto-publication
resume|Avtonashrga ruxsat berish|Разрешить автопубликацию|Allow auto-publication
paused|Avtonashr to‘xtatilgan|Автопубликация остановлена|Auto-publication paused
enabled|Kuzatish|Отслеживать|Monitor
minutes|Interval (daqiqa)|Интервал (мин)|Interval (minutes)
success|Oxirgi muvaffaqiyat|Последняя проверка|Last success
next|Keyingi tekshiruv|Следующая проверка|Next check
check|Hozir tekshirish|Проверить сейчас|Check now
pending|Navbatda|В очереди|Queued
save|Saqlash|Сохранить|Save
settings|Sozlamalar|Настройки|Settings
logs|Tekshiruvlar va xatolar|Проверки и ошибки|Checks and errors
draft|Qoralama|Черновик|Draft
baseline|Avvalgi material|Архив источника|Initial record
duplicate|Takror|Дубликат|Duplicate
changed|O‘zgargan hujjat|Изменение документа|Document changed
notice|Huquqiy holatni tekshiring|Проверьте правовой статус|Review legal status
revoked|Bekor qilish belgisi topildi|Обнаружена отметка об отмене|Repeal marker detected
amendment|O‘zgartirish belgisi topildi|Признак изменения|Amendment marker detected
approve|Tekshirdim, nashr qilish|Проверено, опубликовать|Verified, publish
reject|Rad qilish|Отклонить|Reject
archive|Arxivlash|В архив|Archive
withdraw|Nashrdan qaytarish|Снять с публикации|Unpublish
restore|Tahrirni qoralamaga tiklash|Восстановить правки в черновик|Restore edits to draft
history|Versiyalar tarixi|История версий|Version history
summary|Qisqa izoh (UZ)|Описание (UZ)|Summary (UZ)
links|Bog‘liq sahifalar|Связанные страницы|Related pages
error|Tekshiruv yoki saqlash amalga oshmadi|Ошибка проверки или сохранения|Check or save failed
alert|Bildirishnomalar|Уведомления|Notifications
online|Nashrda|Опубликовано|Published
refresh|Yangilash|Обновить|Refresh
review|Asl manba va tarjima havolalarini tekshiring. Avval tahrirni saqlang.|Проверьте оригинал и ссылки на переводы. Сначала сохраните правки.|Verify original and translation links. Save edits before publishing.
worker|Qo‘lda tekshiruv ham alohida worker orqali bajariladi.|Ручная проверка также выполняется фоновым процессом.|Manual checks also require the background worker.`
export function watchText(l:string):Record<string,string>{return Object.fromEntries(labels.split("\n").map(s=>{const a=s.split("|");return [a[0],a[l==="ru"?2:l==="en"?3:1]]}))}
