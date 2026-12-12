# 3-bosqich bo‘yicha texnik hisobot

2026-yil 12-dekabr · Mahalliy ishchi nusxa

## Baza va tarjimalar

| Toifa | Asl yozuvlar | Uch tildagi variantlar |
|---|---:|---:|
| Profil | 1 | 3 |
| Islohot | 30 | 90 |
| Hujjat | 21 | 63 |
| Ko‘rsatkich | 7 | 21 |
| Manba | 35 | 105 |
| Jami | 94 | 282 |

O‘zbekcha matn asosiy jadvallarda saqlanadi. Rus va ingliz tillarining har birida 94 tadan tarjima bor. 188 tarjimaning barchasi uchinchi tahrirda, published holatida va joriy asl matn bilan mos. translationList va checkTranslation tekshiruvlari har ikki tilda 94/94 natija berdi. Tekshiruvdan o‘tgan nashr uchun scripts/translate-water.mjs ichidagi SHA-256 bilan bazadan hisoblangan qiymat bir xil. Bu tizimdagi tekshiruv holatini tasdiqlaydi. Mustaqil til ekspertizasi o‘tkazilmadi.

42 muharrir qoralamasi va 3 qo‘shimcha islohot–manba bog‘lanishi ham saqlandi. Ular 94 ta kontent yozuviga kirmaydi. Baza qamrovi 2026-12-02 gacha, undagi oxirgi yangilanish 2026-12-07. Sahifalarda sana baza qiymatidan olinadi.

Zaxira va eksport mahalliy .data/backups va .data/exports kataloglariga yozildi. Import alohida .data/phase3-check.sqlite faylida bajarildi. Ish boshida ham, yakunida ham verify natijasi mos. integrity_check ok, foreign_key_check 0. Kontent SHA-256 qiymati `2fd5ce0207932adfe0b2086bd633617366f3dbe2b07e6a28de8139dacbae9092`.

## Sahifalar va navigatsiya

Quyidagi yo‘llarda L o‘rniga uz, ru yoki en qo‘yiladi.

| Yo‘l | Vazifasi |
|---|---|
| /L | Mahalliy portret, qisqa profil, bo‘lim kartalari, natijalar, sanasi bo‘yicha eng yangi uch islohot, manbalar va yangilanish |
| /L/biography | Tug‘ilish, ta’lim, mutaxassislik, ilmiy daraja, institutdagi ilmiy ish va mehnat yo‘li |
| /L/career | Davrlar, lavozimlar, tashkilotlar va manbali xronologiya |
| /L/timeline | Prezident vazifasini bajarish, saylovlar va qasamyod sanalari |
| /L/water-reforms | Yil, hudud, mavzu, matn, voqea turi, sana tartibi va sahifalash |
| /L/water-reforms/[id] | Islohot bayoni, muammo, chora, natija, mavjud hujjat va statistika |
| /L/documents | Farmon, qaror, qonun, dastur, hukumat qarori va hisobotlarga havola |
| /L/statistics | Natija va rejalar, birlik, davr, metodika, tegishli manba |
| /L/sources | Tashkilot va tur guruhlari, qidiruv, sanalar, bog‘langan materiallar |
| /L/search | Profil, faoliyat, islohot, hujjat, ko‘rsatkich va manbalar bo‘yicha guruhlangan qidiruv |
| /L/water-reforms/editor | Mavjud muharrir paneli |

Oldin oltita bo‘lim suv sahifasining ichki yakorlariga yo‘naltirilgan edi. Ular endi mustaqil ochiladi. Eski yakorlar mos bo‘limga olib boradi. Masalan, /uz/water-reforms#manbalar va /uz/water-reforms?event=pq-144#xronologiya tekshirildi. Yangi manzil /uz/water-reforms/pq-144.

Menyu ma’lumotnomalarni guruhlaydi. Joriy sahifa belgilanadi. Mobil menyu hamda klaviaturadagi Escape ishlaydi. Qidiruv va filtrlar URL parametrlarida saqlanadi. Misollar — /uz/search?q=PF-6200, /ru/documents?documents_kind=program, /en/statistics?metrics_id=annual-saving.

## Kontent va cheklovlar

- Prezidentlik xronologiyasiga [2021-yilgi saylov](https://www.president.uz/oz/lists/view/4742) hamda [2023-yilgi saylov sanasi](https://president.uz/oz/lists/view/6274) alohida kiritildi.
- [VMQ-95](https://www.lex.uz/acts/-5304846?ONDATE=03.03.2025+00) va [PQ-144](https://lex.uz/uz/acts/-5884584?ONDATE=02.03.2022+00) o‘rtasidagi aloqa LexUZ orqali tekshirildi. VMQ-95 uchun 2025-03-03 tahririga havola berildi. Hozirgi yuridik kuchi haqida xulosa chiqarilmadi.
- VMQ-95 va qo‘shimcha saylov sanalari sayt kodida saqlanadi. Ular muharrir paneli va SQLite eksportiga kirmaydi. Dastur filtri PQ-250, PQ-2731 va PQ-2910 bo‘yicha ishlaydi. Keyingi dasturlar uchun tasnif yangilanishi kerak. Besh hisobot manbalar katalogidagi filtr orqali ochiladi.
- Yetti ko‘rsatkichdan to‘rttasi natija, uchtasi reja yoki maqsad. Taqqoslash API bo‘sh ro‘yxat qaytardi. Mos yillik qator bo‘lmagani sababli grafik chiqarilmadi.
- 35 manbaning tekshirilgan sanasi bor. Tarjimayi hol, PF-5330 va 2025-yil faoliyat yakunlari uchun e’lon sanasi bazada yo‘q. Ular uchun sana taxmin qilinmadi.
- Portret avval tashqi URL orqali brauzerga bevosita yuklanardi. Muayyan qurilmadagi uzilish sababi alohida tasdiqlanmadi. [Wikimedia Commons nusxasi](https://commons.wikimedia.org/wiki/File:Shavkat_Mirziyoyev_official_portrait.jpg) 1028 × 1200 o‘lchamda 59 354 baytli WebP formatiga o‘tkazildi. Muallif — O‘zbekiston Respublikasi Prezidenti Matbuot xizmati / president.uz. Mahalliy nusxaga ham [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) amal qiladi.
- Mustaqil axborot loyihasi haqidagi izoh saqlandi. Boshqa iqtisodiy yoki siyosiy yo‘nalishlar qo‘shilmadi.

## Tekshiruvlar

- npm run typecheck, npm run lint, npm run build va git diff --check muvaffaqiyatli. npm test — 10/10.
- Lokal production server va Chrome orqali har tilda 9 ta menyu yo‘li, muharrir kirish sahifasi va bitta islohot tafsiloti ochildi. 360, 768 va 1440 px kengliklarda gorizontal sig‘ish tekshirildi. Portret dekodlandi. Sahifa xatosi yoki gorizontal toshish qayd etilmadi.
- Har tilda 9 ta yuqori menyu havolasi bosildi. Mobil menyuning ochilishi, 9 havolaning ko‘rinishi va Escape bilan yopilishi tekshirildi. Har bir mobil havola alohida bosilmadi.
- 30 islohot × 3 tildagi tafsilot sahifalari mahalliy HTTP so‘rovlari bilan tekshirildi. 7 ko‘rsatkich × 3 tildagi manba bog‘lanishlari va ID filtri tasdiqlandi.
- PF-6200 har tilda ikki natija berdi. suv, вод va water so‘rovlari ham tekshirildi. Filtrni yangilash, tilni almashtirish, sana tartibi, yil, tur, hudud, mavzu, dastur, hukumat qarori va eski URL sinovlari o‘tdi.
- Muharrirning haqiqiy hisobiga kirib yozuv nashr qilinmadi. Qoralama, tekshirish, nashr, eskirgan tarjima va import ziddiyatlari izolyatsiyalangan avtomatik testlarda tekshirildi. Tashqi manbalarning hammasi qayta audit qilinmadi. Chrome sinovlari fizik qurilmalarda yoki Safari va Firefox’da takrorlanmadi.
- API dagi reforms, documents, sources, metrics va source-links kengaytirildi. Muharrir autentifikatsiyasi o‘zgartirilmadi. Lokal brauzer sinovi .data/browser/check.mjs, natijalar .data/check.log faylida. Ushbu yordamchi sinov lokal Playwright Core va Chrome talab qiladi.

## Fayllar

Yangi fayllar

- src/app/[locale]/search/page.tsx
- src/app/[locale]/water-reforms/[id]/page.tsx
- src/data/government-document.ts
- public/images/portrait.webp
- BOSQICH-3.md

Tahrirlangan fayllar

- next.config.ts
- src/app/[locale]/page.tsx
- src/app/[locale]/[section]/page.tsx
- src/app/globals.css
- src/components/layout/site-nav.tsx
- src/components/profile/president-water.tsx
- src/components/profile/water-collections.tsx
- src/components/profile/water-timeline.tsx
- src/data/sources.ts
- src/lib/president-water-api.ts
- src/messages/uz.json, src/messages/ru.json, src/messages/en.json
- src/types/president-water.ts

GitHub’ga push qilinmadi. Tashqi serverga joylashtirilmadi. Avvaldan mavjud mahalliy skriptlar o‘zgartirilmadi. 4-bosqich boshlanmadi.
