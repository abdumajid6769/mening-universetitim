# 7-bosqich. Suv xo‘jaligi xaritasi va hududiy tahlil

2026-yil 15-dekabr

## Mahalliy sahifalar

Loyiha papkasida `npm run dev` buyrug‘i bilan mahalliy dasturni 3000-portda ishga tushirish mumkin.

- [O‘zbekiston xaritasi](http://localhost:3000/uz/regions)
- [Suv xo‘jaligi tahlili](http://localhost:3000/uz/analytics)
- [Samarqand viloyati](http://localhost:3000/uz/regions/samarkand) · [Ruscha](http://localhost:3000/ru/regions/samarkand) · [Inglizcha](http://localhost:3000/en/regions/samarkand)
- [Muharrir paneli](http://localhost:3000/uz/water-reforms/editor) → Xarita ma’lumotlari
- [Nashrdagi statistika, CSV](http://localhost:3000/api/president-water/atlas?locale=uz&format=csv)

## Ommaviy ma’lumotlar qamrovi

Asosiy bazada 30 ta nashrdagi islohot, 21 ta hujjat va 7 ta statistik ko‘rsatkich bor. Xarita islohot yozuvining hudud maydonida aniq ko‘rsatilgan joylarni hisoblaydi. Qoraqalpog‘istonga ikkita yozuv bog‘landi. Ular 2017-yildagi ichimlik suvi va oqova suv tizimlari dasturi hamda 2022-yildagi sug‘orish loyihalariga oid. Bu son hududdagi barcha loyihalarni yoki ularning samaradorligini ifodalamaydi.

Qolgan 13 hududga tegishli aniq bog‘lanish yetarli emas. Farg‘ona vodiysi Farg‘ona viloyatiga tenglashtirilmadi. Respublika va bir necha hudud uchun jami ko‘rsatkichlar viloyatlarga taqsimlanmadi. Toshkent shahri alohida tanlanadi. Bo‘sh qiymatlar neytral rang, chiziqcha yoki ma’lumot yo‘qligi haqidagi yozuv bilan beriladi.

6-bosqichdagi 13 hududning kanal rejalari sifat nazoratida qoldi. [PQ-250 hujjatining 2-ilovasi](https://lex.uz/uz/docs/-7686130) bo‘yicha Sirdaryoning yillik qiymatlari yig‘indisi 238,0 km, ko‘rsatilgan jami 238,1 km. **0,1 km tafovut ochiq qoldi.** Muharrir mos hudud va manbani tanlaganda yillik qiymatlarni solishtirishi va yig‘indi mos kelmasa ogohlantirishni ko‘rishi mumkin.

## Xarita va hududiy sahifalar

[Mahalliy geografik manba tavsifi](public/maps/uzbekistan/adm1-v1/SOURCE.md) bo‘yicha Tolegen Akynzhanov tayyorlagan OpenStreetMap geometriyasi ishlatildi. [Mualliflik](https://www.openstreetmap.org/copyright) va [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) havolalari xaritada bor. Ushbu chegara qatlamidan kadastr xulosalari chiqarib bo‘lmaydi.

- Xarita ochilganda mavjud SVG yuklanadi. Yuklanish va xato holatlari uchun xabarlar bor. 14 ta kontur asl identifikator orqali hudud nomlari bilan bog‘lanadi.
- Kursor hudud nomini ko‘rsatadi. Sichqoncha, sensorli ekran, Enter yoki bo‘sh joy tugmasi orqali hudud tanlanadi. Tanlov rangli chegara bilan ajratiladi. Kattalashtirish, kichraytirish, surish va dastlabki ko‘rinishga qaytish mumkin.
- Har bir hududning o‘zbek, rus va ingliz tilidagi mustaqil manzili bor. Hudud sahifasidan xaritaga tanlovni saqlagan holda qaytiladi. Bog‘langan islohot, tegishli hujjat, ko‘rsatkich, manba va tekshiruv sanasi mavjud bo‘lsa chiqariladi.
- Islohotlar soni, suv tejash, kanallarni betonlash, irrigatsiya, nasoslar, investitsiya va suv loyihalari uchun 7 ta qatlam tanlovi bor. Rang shkalasi mos qiymatlardan hisoblanadi. Davr va birlik ko‘rsatiladi. Hududiy taqsimot jadvalida manbalar ochiladi.
- Rasmiy WGS84 koordinatasi berilganda GeoJSON poligoni va uning ichki bo‘shliqlari tekshiriladi. Obyekt ma’lumoti xarita proyeksiyasiga o‘tkaziladi. Suv ombori, kanal, nasos stansiyasi, irrigatsiya yoki suv tejash loyihasi uchun manbaga bog‘langan belgi chiqarish mumkin. Bazada tasdiqlangan nuqtalar topilmagani sababli belgi qo‘yilmadi.

## Tahlil va taqqoslash

Yillik chiziqli grafik 2016–2026-yillardagi nashrdagi islohotlarni ularning sanasi bo‘yicha hisoblaydi. 2026-yil bazadagi mavjud davrni qamrab oladi. Yillik jadval ham mavjud. Alohida kartalarda qiymat, davr, birlik, reja yoki natija, usul va manba chiqariladi.

Ikki yoki uch hudud tanlanadi. Jadvalda qiymat, gorizontal ustun va manba beriladi. To‘rtinchi tanlov cheklanadi. Hududlar reytingi tuzilmaydi. Bir xil ko‘rsatkich, usul, yil, davr, birlik, qatlam va reja yoki natija holati talab qilinadi. Takroriy yoki mos kelmaydigan qiymatlar aralashtirilmaydi. Reja va natija juftligi uchun ayni hudud va mos davr talab qilinadi. Loyiha holatlari hududga bog‘langan nashrdagi islohotlar bo‘yicha hisoblanadi.

Filtrlar URL manzilidagi `region`, `year`, `topic`, `kind`, `stage`, `metric`, `mode`, `layer` va `compare` parametrlari orqali saqlanadi. [Tanlov misoli](http://localhost:3000/uz/regions?compare=samarqand,andijon&layer=irrigation&year=2025) nashrdagi raqamlar yetishmaganda bo‘sh holatni ko‘rsatadi.

## Muharrir, API va xavfsizlik

- `GET /api/president-water/atlas?locale=uz` nashrdagi islohotlar va ko‘rsatkichlarni JSON shaklida qaytaradi. `format=csv` parametrida faqat qiymatli statistika chiqariladi. CSV tarkibiga nom, hudud, yil, davr, qiymat, birlik, tur, usul, manba va tekshiruv sanasi kiradi. UTF-8 ishlatiladi. Qo‘shtirnoqlar va formula sifatida talqin qilinadigan kataklar himoyalangan.
- `GET /api/president-water/editor?lookup=atlas` vakolatli muharrirga yozuvlar, manbalar, islohotlar va oldingi sifat nazorati rejalarini beradi. `POST /api/president-water/editor` so‘rovida `action=atlas` va `save`, `verify`, `publish`, `archive` amallari ishlaydi.
- Muharrir hudud, islohot, qatlam, holat, manba, yil, qiymat, birlik, koordinata, uch tildagi nom va hisoblash usulini boshqaradi. Yangi tahrir qoralamaga tushadi. Tekshiruvsiz nashrga o‘tish mumkin emas. Oldingi nashr yangi nusxa tasdiqlanguncha saqlanadi. Arxivlash ommaviy nusxani olib tashlaydi.
- Mavjud sessiya va so‘rov manzili nazorati saqlandi. Parametrli SQL, tranzaksiya, tahrir raqami, ishonchli domen va tekshirilgan manba nazorati ishlatiladi. Har bir o‘zgarish tarixga yoziladi. Ommaviy so‘rovlar qoralama maydonini o‘qimaydi.

## Baza va zaxiralar

| Tekshiruv | Oldin | Keyin |
|---|---:|---:|
| Asosiy yozuvlar | 128 | 128 |
| Uch tildagi variantlar | 384 | 384 |
| 6-bosqich qoralamalari | 34 | 34 |
| Ruscha va inglizcha qoralamalar | 68 | 68 |
| Muharrir yozuvlari | 76 | 76 |

128 ta asl yozuv va har bir qo‘shimcha tildagi 128 tadan variant hisoblandi. Yangi `008-atlas.sql` migratsiyasi avval alohida nusxada sinaldi. Asosiy bazaga qo‘shilgan `president_atlas` jadvalida identifikator, qoralama, ommaviy nusxa, holat va tahrir raqami bor. Asosiy jadvalga sinov yozuvlari kiritilmadi.

- Migratsiyagacha `.data/backups/president-2026-12-15T10-24-41.225Z.sqlite`
- Migratsiyadan keyin `.data/backups/president-2026-12-15T10-35-25.231Z.sqlite`
- Yangi v5 eksporti `.data/exports/president-2026-12-15T10-35-14.434Z.json`
- Bir xil formatga keltirilgan kontentning SHA-256 qiymati `01d391972723eb667fa71b1af69b3cccc80ba894e3ea3b319acfb58a42160d90`

Eski v4 fayli va yangi v5 eksporti alohida bazalarga tiklandi. Asosiy baza bilan tenglik tasdiqlandi. Ikki arxivlangan xarita yozuviga ega sinov nusxasi ham eksport, import va qayta solishtirishdan o‘tdi. Oldingi formatlarni o‘qish kodi saqlandi.

## Amaliy tekshiruvlar

| Tekshiruv | Natija |
|---|---|
| Chrome, alohida SQLite va vaqtinchalik muharrir | Kirish va xarita bo‘limi ishladi. Sessiyasiz so‘rov 401 qaytardi |
| Qoralama, tekshiruv, nashr, arxiv | Sinov bazasida o‘tdi. Qoralama JSON va CSV orqali chiqmadi |
| Andijon, Samarqand va Toshkent shahri | Ikki hududning 2025-yilgi rejalari sinov nusxasida solishtirildi. Uchinchi hudud bo‘sh qoldi |
| Xarita | 14 hududning har biri sichqoncha va klaviaturada tanlandi. Kursor nomlari, masshtab tugmalari va 7 qatlam tekshirildi |
| Hududiy sahifalar | 42 ta HTTP 200 javobi va tegishli tildagi 42 sarlavha tekshirildi |
| Filtrlar | Yil, hudud, mavzu, tur, holat, ko‘rsatkich va reja tanlovi, qayta yuklash, mos CSV tekshirildi |
| Grafik va CSV | Yillik grafik ochildi. Umumiy faylda sarlavha va 7 yozuv, sinovdagi filtrlangan faylda 2 yozuv bor |
| Ekran o‘lchamlari | 375 × 812, 820 × 1050 va 1440 × 1024. Sahifada gorizontal toshish kuzatilmadi. Ikki kichik o‘lchamda tegib tanlash sinaldi |
| SQLite | Yaxlitlik tekshiruvi muvaffaqiyatli, tashqi kalit xatolari yo‘q |
| TypeScript, ESLint, production build | Muvaffaqiyatli |
| Avtomatik testlar | 17 ta testdan 17 tasi o‘tdi |

Takroriy sinov uchun `npm run build`, so‘ng `node scripts/atlas-browser.mjs` ishlatiladi. Mahalliy Chrome kerak. Sinov vaqtinchalik bazani va 3497-portdagi jarayonni ishlatadi. Sinov yakunida jarayon to‘xtatiladi.

## Skrinshotlar

[Xarita va hudud paneli](audit-7/map.png) · [Tahlil](audit-7/screen-1440.png) · [Planshet](audit-7/screen-820.png) · [Telefon](audit-7/screen-375.png) · [Muharrirning sinov formasi](audit-7/editor.png)

## Qolgan cheklovlar

Asosiy bazada olti mavzuli qatlamga mos nashrdagi hududiy statistik qatorlar, loyiha holatlari va taqqoslanadigan reja–natija juftliklari yo‘q. Shuning uchun tegishli bo‘limlarda ma’lumot yetishmasligi ko‘rsatiladi. Yangi hududiy ko‘rsatkichlar uchun hisobot davri kalendar yilidir. Uch til bitta yozuv sifatida tasdiqlanadi. Xarita yozuvlari tarixdan bir tugma bilan tiklanmaydi. Koordinatalarning rasmiy manbaga mosligini muharrir tekshiradi. Haqiqiy obyekt belgisi, haqiqiy reja–natija juftligi va jismoniy telefon sinovi bajarilmadi.

GitHub’ga yuborilmadi, serverga joylashtirilmadi. 8-bosqich boshlanmadi.
