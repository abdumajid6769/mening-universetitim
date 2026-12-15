import type { Language } from "./atlas-model";
const dictionary = `map|Xarita|Карта|Map
analytics|Tahlil|Аналитика|Analytics
title|Hududlar bo‘yicha suv islohotlari|Водные реформы по регионам|Water reforms by region
overview|Suv xo‘jaligi tahlili|Анализ водного хозяйства|Water sector analytics
region|Hudud|Регион|Region
year|Yil yoki davr|Год или период|Year or period
period|Hisobot davri|Отчётный период|Reporting period
topic|Mavzu|Тема|Topic
kind|Islohot turi|Тип реформы|Reform type
stage|Loyiha holati|Статус проекта|Project status
mode|Reja yoki natija|План или результат|Plan or result
metric|Ko‘rsatkich|Показатель|Indicator
all|Barchasi|Все|All
reset|Filtrlarni tozalash|Сбросить фильтры|Clear filters
layers|Xarita qatlami|Слой карты|Map layer
count|Islohotlar soni|Число реформ|Reform count
saving|Suv tejovchi texnologiyalar|Водосберегающие технологии|Water-saving technologies
lining|Kanallarni betonlash|Бетонирование каналов|Canal lining
irrigation|Irrigatsiya infratuzilmasi|Ирригационная инфраструктура|Irrigation infrastructure
pumps|Nasos stansiyalari|Насосные станции|Pumping stations
investment|Suv xo‘jaligi investitsiyalari|Инвестиции в водное хозяйство|Water sector investments
projects|Hududiy suv loyihalari|Региональные водные проекты|Regional water projects
initiative|Tashabbus|Инициатива|Initiative
plan|Tasdiqlangan reja|Утверждённый план|Approved plan
ongoing|Jarayonda|В работе|In progress
completed|Yakunlangan|Завершено|Completed
result|Natija|Результат|Result
unknown|Holati tasdiqlanmagan|Статус не подтверждён|Status unconfirmed
target|Reja|План|Plan
reservoir|Suv ombori|Водохранилище|Reservoir
canal|Kanal|Канал|Canal
station|Nasos stansiyasi|Насосная станция|Pumping station
project|Irrigatsiya loyihasi|Ирригационный проект|Irrigation project
technology|Suv tejash loyihasi|Водосберегающий проект|Water conservation project
object|Inshoot yoki loyiha|Объект или проект|Facility or project
lat|Kenglik|Широта|Latitude
lon|Uzunlik|Долгота|Longitude
empty|Ma’lumot mavjud emas|Нет данных|No data available
loading|Xarita yuklanmoqda…|Загрузка карты…|Loading map…
error|Xaritani yuklab bo‘lmadi|Карта недоступна|Map unavailable
zoomIn|Kattalashtirish|Приблизить|Zoom in
zoomOut|Kichraytirish|Отдалить|Zoom out
fit|Xaritani tiklash|Сбросить карту|Reset map
open|Hudud sahifasi|Страница региона|Region page
compare|Hududlarni taqqoslash|Сравнение регионов|Compare regions
compareHint|Ikki yoki uchta hududni tanlang.|Выберите два или три региона.|Choose two or three regions.
note|Faqat hududi aniq ko‘rsatilgan nashrlar hisoblanadi. Bo‘sh qiymat nolni anglatmaydi.|Учтены только публикации с явным указанием региона. Пропуск не означает ноль.|Only records explicitly tied to a region are counted. Missing values do not mean zero.
unequal|Bir xil davr, usul va birlikdagi qiymatlar yetarli emas.|Недостаточно данных за один период с одинаковыми единицами и методикой.|Insufficient data with matching periods, units and methods.
source|Rasmiy manba|Официальный источник|Official source
sources|Manbalar|Источники|Sources
checked|Tekshirilgan sana|Дата проверки|Reviewed
reforms|Islohotlar|Реформы|Reforms
docs|Hujjatlar|Документы|Documents
stats|Statistik ko‘rsatkichlar|Показатели|Indicators
unit|Birlik|Единица|Unit
value|Qiymat|Значение|Value
download|CSV yuklash|Скачать CSV|Download CSV
trend|Yillar bo‘yicha islohotlar|Реформы по годам|Reforms by year
distribution|Hududiy taqsimot|Распределение по регионам|Regional distribution
table|Jadval ko‘rinishi|Таблица|Data table
method|Hisoblash usuli|Методика|Methodology
area|Hudud|Регион|Region
event|Bog‘langan islohot|Связанная реформа|Linked reform
date|Tekshirish sanasi|Дата проверки|Review date
layer|Mavzuli qatlam|Тематический слой|Thematic layer
editor|Xarita ma’lumotlari|Данные карты|Map data
add|Yangi yozuv|Новая запись|New entry
save|Qoralamani saqlash|Сохранить черновик|Save draft
verify|Manbani tekshirdim|Источник проверен|I verified the source
publish|Nashr qilish|Опубликовать|Publish
archive|Arxivlash|В архив|Archive
draft|Qoralama|Черновик|Draft
reviewed|Tekshirilgan|Проверено|Reviewed
published|Nashrda|Опубликовано|Published
archived|Arxivda|В архиве|Archived
guide|Faqat manbada aniq berilgan yillik qiymatlarni kiriting. Koordinatalarni rasmiy WGS84 ma’lumoti bo‘lsagina to‘ldiring. Taqqoslash uchun nom va usul bir xil bo‘lishi kerak.|Вводите только годовые значения из источника. Координаты указывайте лишь по официальным данным WGS84. Для сравнения нужны одинаковые название и методика.|Use annual figures from the source only. Enter coordinates only with official WGS84 evidence. Comparisons require matching names and methodology.
status|Holatlar bo‘yicha|По статусам|By status
regions|Hududlar|Регионы|Regions
more|Batafsil|Подробнее|Read more
select|Tanlang|Выберите|Select
pairs|Reja va natija|План и результат|Plan and result
records|yozuv|записей|records
filter|Filtrlar|Фильтры|Filters
warning|Nashr qilingan taqqoslanadigan ma’lumot yo‘q.|Нет сопоставимых опубликованных данных.|No comparable published data.
cancel|Bekor qilish|Отмена|Cancel
marker|Xarita belgisi|Метка карты|Map marker
name|Nomi|Название|Name
national|O‘zbekiston|Узбекистан|Uzbekistan
reviewNote|Sifat nazoratidagi reja, nashr qilinmagan|План на проверке, не опубликован|Plan under review, unpublished
discrepancy|Yillik qiymatlar yig‘indisi jami bilan mos emas|Сумма по годам не совпадает с итогом|Annual figures do not add up to the total
retry|Qayta urinish|Повторить|Retry`;
export function atlasText(locale: Language): Record<string, string> {
  const index = { uz: 1, ru: 2, en: 3 }[locale];
  return Object.fromEntries(
    dictionary.split("\n").map((line) => {
      const a = line.split("|");
      return [a[0], a[index]];
    }),
  );
}

export function atlasUnit(unit: string, l: Language) {
  const units: Record<string, string[]> = {
    gektar: ["га", "ha"],
    "ming gektar": ["тыс. га", "thousand ha"],
    "mln gektar": ["млн га", "million ha"],
    "m³": ["м³", "m³"],
    "ming m³": ["тыс. м³", "thousand m³"],
    "mln m³": ["млн м³", "million m³"],
    "mlrd m³": ["млрд м³", "billion m³"],
    m: ["м", "m"],
    km: ["км", "km"],
    ta: ["шт.", "units"],
    "mlrd so‘m": ["млрд сумов", "billion UZS"],
    "mln AQSh dollari": ["млн долл. США", "million USD"],
  };
  return l === "uz" ? unit : units[unit]?.[l === "ru" ? 0 : 1] || unit;
}
