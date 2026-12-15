# 5-bosqich. Suv xo‘jaligi sayti uchun kontent boshqaruvi

2026-yil 15-dekabr · Mahalliy loyiha

## Kirish

[Muharrir paneli](http://localhost:3000/uz/water-reforms/editor) mavjud muharrir hisobi bilan ishlaydi. Loyiha papkasida `npm run dev` buyrug‘i bilan mahalliy ilovani ishga tushiring. Tayyor ishlab chiqarish yig‘ilmasini tekshirish uchun `npm run start -- -H 127.0.0.1 -p 3000` ham ishlaydi. Brauzerda aynan `localhost` nomini ishlating. So‘rov manzili shu nom bilan sozlangan. Sinov uchun ishga tushirilgan jarayonlar to‘xtatildi.

[Ruscha sahifa](http://localhost:3000/ru/water-reforms/editor) va [inglizcha sahifa](http://localhost:3000/en/water-reforms/editor) ham mavjud. Yangi boshqaruv bo‘limlarining ayrim yozuvlari uchala sahifada ham o‘zbekcha.

## Asosiy natija va ma’lumotlarning saqlanishi

Avvalgi panelda to‘rt turdagi yozuv, manbaga bog‘liqlik tekshiruvi, qoralama, tekshirish, nashr va arxiv amallari bo‘lgan. Ruscha va inglizcha matnlarning amaldagi nusxalari tahrirdagi nusxalardan ajratilgan. Avvalgi tekshiruvlar saqlandi. Qayta tiklash, nashrdan olish, boshqaruv ko‘rsatkichlari, media, sozlamalar va o‘zgarishlar tarixi qo‘shildi.

| Ma’lumot | Oldin | Keyin |
|---|---:|---:|
| Suv islohotlari | 30 | 30 |
| Hujjatlar | 21 | 21 |
| Statistik ko‘rsatkichlar | 7 | 7 |
| Manbalar | 35 | 35 |
| Prezident profili | 1 | 1 |
| Asosiy yozuvlar jami | 94 | 94 |
| Ruscha va inglizcha tarjimalar | 188 | 188 |
| O‘zbekcha asl matnlar bilan jami | 282 | 282 |
| Muharrir yozuvlari | 42 | 42 |
| Qo‘shimcha manba bog‘lanishlari | 3 | 3 |

Boshqaruv panelidagi **95 ta** yozuvga avvaldan arxivda turgan va ommaviy jadvalga kirmagan bitta qoralama ham kiradi. Nashrda 94 ta yozuv bor. Eski nashri ochiq turib, yangi qoralamasi yaratilgan yozuv ikkala ko‘rsatkichda ham hisoblanadi. Sonlar baza so‘rovlaridan olinadi.

Migratsiya dastlab alohida nusxada sinovdan o‘tdi. Asosiy bazada migratsiya raqamlari jadvalidan boshqa barcha eski jadvallarning har bir satri va ustuni zaxira bilan solishtirildi. Farq yo‘q. Yangi tarix va media jadvallari asosiy bazada bo‘sh. Sinov yozuvlari alohida nusxalarda qoldi.

## Boshqaruv tartibi

- Yon menyuda umumiy boshqaruv, suv islohotlari, hujjatlar, statistika, tarjimayi hol, rasmiy manbalar, tarjimalar, media, versiyalar, arxiv, sozlamalar va qo‘shimcha hujjat ochiladi. Kichik ekranda menyu gorizontal aylanadi.
- Umumiy oynada nashrlar, qoralamalar, tekshirilgan va arxivlangan yozuvlar, tarjimalarning besh holati hamda oxirgi tahrirlar ko‘rsatiladi. Yangi tarix hali bo‘lmasa, avvalgi muharrir yozuvlarining oxirgi tahrir vaqtlari chiqariladi.
- Islohot, hujjat, ko‘rsatkich va manbani yaratish va tahrirlash mumkin. Qidiruv, yil va holat filtrlari, sarlavha hamda sana bo‘yicha saralash bor. Har bir guruh ichida saralash alohida bajariladi.
- Yozuvni saqlang, birlamchi manba bilan solishtiring, tekshiruvni qayd eting va nashr qiling. Qoralama avvalgi ochiq nusxani almashtirmaydi. Nashrdan olish yozuvni qoralamaga o‘tkazadi. Arxivlashdan oldin tasdiq so‘raladi. Arxivdan tiklanganda qayta tekshiruv talab qilinadi.
- Islohotda sarlavha, izoh, batafsil matn, sana, hudud, yo‘nalish, tur, muammo, chora, amalga oshirilgan ish, natija, reja, teglar, manbalar, muqova va ilovalar boshqariladi. Hujjat va ko‘rsatkichni o‘z bo‘limida islohotga bog‘lash mumkin. Amaldagi sxemada bir islohotga bittadan asosiy hujjat va ko‘rsatkich ulanadi.
- Reja va amalga oshirilgan ish alohida ko‘rsatiladi. Bosh sahifadagi natijalar uchun faqat natija turidagi ko‘rsatkichlar qabul qilinadi. Matnning faktik to‘g‘riligini muharrir tekshiradi.
- Manbada tashkilot, sarlavha, HTTPS manzil, tur, e’lon va tekshiruv sanalari, havola holati va bog‘langan yozuvlar bor. Yangi manba uchun domen ro‘yxatda bo‘lishi va havola tekshirilishi shart. Bog‘langan faol manbani arxivlab bo‘lmaydi. Domenlar aniq nom bilan solishtiriladi.
- Tarjimalar bo‘limida o‘zbekcha asl matn bilan tanlangan ruscha yoki inglizcha nusxa yonma-yon turadi. Asl yozuv tahririga o‘tish tugmasi bor. Asl nusxa o‘zgarsa, mos kelmaydigan tarjima eskirgan deb belgilanadi. Raqamlar va ayrim hujjat kodlari solishtiriladi. Tekshirilmagan tarjima ochiq nusxaga o‘tmaydi.
- Oldindan ko‘rish muharrir sahifasida alohida 1100, 768 yoki 375 piksel kenglikdagi oynada ishlaydi. Islohot uchun ommaviy sahifadagi tafsilotlar komponenti va sayt uslublari ishlatiladi. Qoralama uchun tashqaridan ochiladigan manzil yaratilmaydi.
- Versiyalar tarixida vaqt, muharrir, amal, kiritilgan sabab va ikki nusxa saqlanadi. Oldingi yoki keyingi qiymatlarni tiklash yangi tahrir yaratadi. Kontent va tarjima qoralama sifatida tiklanadi. Media tavsifi kutubxonada yangi tahrir sifatida saqlanadi. Sabab maydoni ixtiyoriy, bo‘sh qolsa amal nomi saqlanadi.

## Mavzu, tarjimayi hol va VMQ-95

`BOSQICH-4-MAVZU.md` dagi 2016-09-08, 2016-12-04, 2016-12-14, 2021-10-24, 2021-11-06, 2023-07-09 va 2023-07-14 bandlari ko‘rib chiqildi. Hech biri asosiy bazadan o‘chirilmadi yoki yashirilmadi. Beshtasi profilda qoldi. Ikki saylov sanasi, uch tildagi mavjud matnlar va havolalar migratsiya orqali profil sozlamalariga ko‘chirildi. Sahifa kodidagi qo‘shib chiqarish olib tashlandi. Tarjimayi hol bo‘limida tegishli arxiv belgisini o‘zgartirib, tahrirni tekshirish va nashr qilish kerak. Shu tartibda tiklash ham mumkin. Qidiruv va xronologiya bir xil ochiq profildan foydalanadi.

Ta’lim, mutaxassislik, mehnat faoliyati, qisqa tarjimayi hol hamda suv xo‘jaligidagi faoliyat alohida tahrirlanadi. Yangi faoliyat maydoni tasdiqlangan matn kiritilguncha bo‘sh. Ichimlik suvi tarmoqlari uchun ishlatilgan umumiy ma’ruza manbasi saqlandi.

VMQ-95 avvalgi PQ-144 bog‘lanishi bilan qo‘shimcha hujjat sozlamasiga ko‘chirildi. Raqam, sana, tahrir sanasi, manzil, bog‘lanish, uch tildagi sarlavha va arxiv holati boshqariladi. Hukumat hujjatlari so‘rovida bitta VMQ-95 qaytdi. Asosiy 21 hujjat orasiga takroriy yozuv qo‘shilmadi.

## Sayt sozlamalari

Bosh sarlavha, tavsif, portret, uchtagacha tanlangan islohot va natija, ishonchli domenlar, qamrov oxiri, tekshiruv sanasi, bosh sahifa va yetti bo‘limning uch tildagi qidiruv tizimi sarlavhalari hamda tavsiflari boshqariladi.

Asosiy bazaning tasdiqlangan qamrovi 2026-yil 2-dekabr holatida qoldi. Muharrir tekshiruvdan keyin davrni uzaytirishi mumkin. Qamrov oxiri tekshirilgan sanadan, tekshiruv esa bugundan keyin bo‘la olmaydi. Davrni orqaga qisqartirish bloklangan. Sinov nusxasida 10-dekabrgacha uzaytirish va bosh sahifa matnini nashr qilish tekshirildi.

## Media va saqlash

JPG, PNG va WebP fayllari haqiqiy dekoder bilan ochiladi. Kirish chegarasi 5 MiB va 24 million piksel. Rasm yo‘nalishi to‘g‘rilanadi, eng katta tomoni 2048 pikselgacha kichraytiriladi va WebP ko‘rinishida saqlanadi. Asl rasm baytlari alohida saqlanmaydi. PDF tuzilishi o‘qiladi va qayta yoziladi. 500 sahifadan ko‘p, shifrlangan, faol skript, biriktirma yoki interaktiv izohli hujjatlar rad etilishi mumkin.

Fayl identifikatori saqlanadigan baytlarning SHA-256 qiymati. Tavsif, muallif, manba, litsenziya va uch tildagi muqobil matnlar tahrirlanadi. Kutubxonada qidirish, faylni ochish va qaysi yozuvlar foydalanayotganini ko‘rish mumkin. Islohot muqovasi va ilovalari uchun ochiq tavsif nusxasi islohot nashrida olinadi. Kutubxonadagi keyingi o‘zgarishlarning ommaga chiqishi uchun islohotni qayta nashr qilish kerak.

`src/lib/media-storage.ts` faylni yozish va o‘qishni ajratadi. Hozirgi saqlash joyi doimiy SQLite fayli. Kelajakdagi tashqi saqlash xizmati uchun alohida ulanish, fayllarni ko‘chirish va zaxira mexanizmi kerak. SQLite ichidagi Base64 ma’lumot fayl hajmini oshiradi.

## Sxema, zaxira va tiklash

`database/president-water/006-cms.sql` va `scripts/cms-seed.mjs` orqali quyidagi jadvallar yaratildi.

| Jadval | Vazifasi |
|---|---|
| `president_config` | Profil, sayt va qo‘shimcha hujjatning qoralama hamda ochiq nusxasi, holati va tahrir raqami |
| `president_history` | Mas’ul muharrir, vaqt, sabab, eski va yangi nusxa |
| `president_media` | Fayl identifikatori, turi, baytlari, tavsiflari va tahrir raqami |

- Dastlabki zaxira `.data/backups/president-2026-12-15T09-37-39.858Z.sqlite`.
- Migratsiyadan keyingi zaxira `.data/backups/president-2026-12-15T09-51-37.120Z.sqlite`.
- Asosiy eksport `.data/exports/president-2026-12-15T09-51-37.221Z.json`.
- Asosiy eksport va qayta tiklangan ma’lumotlar nazorat summasi `2b0d97721d270b9fcd52bf7a7edaa3c6b98c26d5748acbffa807405937da292e`.

`npm run db:backup` SQLite nusxasini yaratadi. `npm run db:export` uchinchi formatdagi JSON chiqaradi. `npm run db:import -- <eksport.json> <yangi.sqlite>` yangi faylga tiklaydi. `npm run db:verify -- <yangi.sqlite>` joriy baza bilan solishtiradi. Mavjud, farqli baza ustiga yozilmaydi. Birinchi va ikkinchi formatdagi haqiqiy eski eksportlar alohida bazalarga tiklandi. Birinchi formatda tarjima jadvali bo‘lmagani uchun u bo‘sh tiklanadi.

To‘liq SQLite zaxirasida sessiya jadvallari ham bor. JSON eksportiga sessiyalar va kirish urinishlari kiritilmaydi. Tarixda muharrir nomi va qoralamalar mavjud. Ikkala turdagi nusxani yopiq saqlash kerak. Import uchun ishonchli nusxalardan foydalaning. Nazorat summasi fayl muallifini tasdiqlamaydi.

## Marshrutlar va himoya

| Manzil yoki amal | Natija |
|---|---|
| `/{locale}/water-reforms/editor` | Avvalgi kirish manzili, yangi yon menyu va ish oynalari |
| `GET /api/president-water/editor?lookup=dashboard` | Vakolatli foydalanuvchiga hisoblar, so‘nggi tahrirlar, media va sozlamalar |
| `GET /api/president-water/editor?lookup=dashboard&tab=history` | To‘liq tarix |
| `POST /api/president-water/editor` | Eski amallar bilan birga `config`, `unpublish`, `restore`. Tarixdan tiklash mavjud saqlash tekshiruvlaridan o‘tadi |
| `POST /api/president-water/editor?action=media` | Himoyalangan media yuklash yoki tavsif tahriri |
| `GET /api/president-water/media/{id}` | Yangi marshrut. Nashrdagi islohot yoki portretga bog‘lanmagan fayl sessiyasiz ochilmaydi |

Eski scrypt tekshiruvi, sakkiz soatlik sessiya, kirish urinishlari cheklovi, HttpOnly, SameSite=Strict va HTTPS uchun Secure saqlandi. Yozish so‘rovi manzili tekshiriladi. Oddiy JSON uchun 64 000 bayt, media so‘rovi uchun 7 100 000 bayt chegara qo‘yilgan. So‘rov oqimi o‘qilayotganda hajm tekshiriladi. SQL qiymatlari parametrlarda uzatiladi. Matnlar React orqali chiqariladi. Media javobida tur aniqlashni cheklash, keshlamaslik va indekslamaslik sarlavhalari bor. Muharrir sahifasi indekslanmaydi. Tahrir raqami eskirsa saqlash rad etiladi. Doimiy o‘chirish amali qo‘shilmadi.

## Haqiqiy sinovlar

`npm run build` dan so‘ng `npm run test:cms` mahalliy Chrome va Playwright Core orqali ishlaydi. Sinov boshlang‘ich holatdagi baza nusxasiga mo‘ljallangan. Skript har safar alohida SQLite nusxasi yaratadi, nusxadagi sessiyalarni tozalaydi va tasodifiy parolli vaqtinchalik hisobni faqat sinov jarayoniga beradi. Sinov manzili `127.0.0.1:3495`. Haqiqiy hisob paroli ishlatilmadi.

| Sinov | Kuzatilgan natija |
|---|---|
| Kirish, umumiy panel, PNG yuklash va muqova tanlash | Muvaffaqiyatli. Nashrgacha fayl ochiq so‘rovda 404 qaytardi |
| Yangi suv islohoti, qoralama va oldindan ko‘rish | Uchta oyna kengligi tekshirildi. Ochiq API 404 qaytardi, sahifa matnida qoralama yo‘q |
| Tekshiruv va nashr | Alohida sessiyasiz brauzer sahifasida sarlavha topildi, muqova so‘rovi 200 qaytardi |
| Inglizcha tarjima | Alohida tahrir, saqlash, tekshiruv va nashr o‘tdi |
| Nashrdagi sinov yozuvini tahrirlash va avvalgi qiymatni tiklash | Yangi tarix yozuvi paydo bo‘ldi. Dastlab aniqlangan ro‘yxatning eskirib qolishi tuzatilib, sinov qayta o‘tdi |
| Arxivlash, tiklash, qayta tekshirish, nashr va nashrdan olish | Tiklangan qoralama va nashrdan olingan yozuv API orqali ochilmadi |
| Chiqish | Kirish oynasi qaytdi, yopiq GET va POST so‘rovlari 401 qaytardi |
| Sessiyali API orqali qo‘shimcha tekshiruv | Begona manzil 403, eski tahrir 409 qaytardi |
| Fayl tekshiruvi | JPG, PNG, WebP va oddiy PDF qabul qilindi. Soxta rasm, 5 MiB dan ortiq fayl va skriptli PDF rad etildi |
| Profil, VMQ-95 va sozlamalar | API orqali yetti band uch tilda yashirildi va tiklandi. Qo‘shimcha hujjat arxivlanganda katalogdan chiqdi. Bosh sahifa yangilandi |
| Asosiy mahalliy manzil | Kirish sahifasi va uchala bosh sahifa 200, sessiyasiz boshqaruv ma’lumotlari 401 qaytardi |

TypeScript va ESLint xatosiz yakunlandi. 10 ta avtomatik testdan 10 tasi o‘tdi. Ishlab chiqarish yig‘ilmasi muvaffaqiyatli. SQLite yaxlitlik tekshiruvi muvaffaqiyatli, tashqi kalit xatolari soni nol. Yakuniy sinov nusxasida 4 ta media fayli, 29 ta tarix yozuvi va 3 ta sozlama eksport qilindi. Import va tekshiruvdagi SHA-256 bir xil bo‘ldi — `dc774eec3ab2a0a5d00be807bc95fd63f755beae48581288369ad08f6aa2d1e5`.

## Skrinshotlar

Rasmlar faqat vaqtinchalik hisob va ajratilgan sinov bazasidan olingan.

| Ko‘rinish | Ko‘rinish |
|---|---|
| ![Umumiy panel](audit-5/panel.png) | ![Media kutubxonasi](audit-5/media.png) |
| ![Mobil oldindan ko‘rish](audit-5/preview.png) | ![Sinovdagi ochiq sahifa](audit-5/public.png) |
| ![Tarjima](audit-5/translation.png) | ![Versiyalar](audit-5/history.png) |
| ![Profil](audit-5/profile.png) | ![Sayt sozlamalari](audit-5/settings.png) |

## Qolgan cheklovlar

- Yangi tarjima uchun asl yozuv avval nashrda bo‘lishi kerak. Uch tilni bir vaqtda bitta amal bilan nashr qilish yo‘q. Sinovda yangi tarjima ingliz tilida kiritildi. Ruscha yangi matn kiritish alohida takrorlanmadi.
- Profil va VMQ-95 yagona sozlama yozuvlari sifatida boshqariladi. Yangi profil yoki tarixiy band qo‘shish uchun alohida forma yo‘q. Profilning ayrim qismlarini arxivlash mumkin. Butun profilni nashrdan olish amali yo‘q.
- Islohotdan boshqa kontent turlarining oldindan ko‘rishi umumiy maqola qolipida. Butun sahifa navigatsiyasi va barcha katalog filtrlari takrorlanmaydi.
- Havola ishlashini muharrir qo‘lda belgilaydi. Avtomatik tashqi havola tekshiruvi, antivirus xizmati va mustaqil xavfsizlik auditi bajarilmadi. PDF siyosati ayrim xavfsiz interaktiv hujjatlarni ham rad etadi.
- Tarix migratsiyadan keyingi o‘zgarishlardan boshlanadi. Avvalgi tahrirlarning yo‘q nusxalari qayta yaratilmagan. To‘liq tarix hozircha sahifalarga bo‘linmagan.
- Brauzer tekshiruvi Chrome’da bajarildi. Alohida jismoniy mobil qurilmalar, boshqa brauzerlar va katta yuklama sinovdan o‘tkazilmadi.

GitHub’ga yuborilmadi. Tashqi serverga joylashtirilmadi. 6-bosqich boshlanmadi.
