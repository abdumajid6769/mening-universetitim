# Suv Ufqi

TIQXMMI va O‘zbekiston yangiliklari, Prezident tashabbuslari, inshootlar va suv xo‘jaligi haqida olti tilli o‘quv portali.

[Suv Ufqi sayti](https://abdumajid6769.github.io/mening-universetitim/)

Sayt o‘zbek, rus, soddalashtirilgan xitoy, turkman, ingliz va qozoq tillarida mavjud. Mahalliy ko‘rish uchun `frontend/public/index.html` faylini brauzerda oching. Yangiliklar va islohotlarni qidirish, filtrlash hamda suratlarni kattalashtirish brauzerda ishlaydi.

## Loyiha papkalari

- `frontend/public/` — tayyor HTML sahifalar, CSS, brauzerda ishlaydigan JavaScript va suratlar.
- `frontend/templates/` — bosh sahifa, «Loyiha haqida» va strategiya sahifalarining shablonlari.
- `backend/` — matn va shablonlardan statik sahifalarni yig‘adigan Node.js skriptlari. Matnlar va strategiya ma’lumotlari `backend/data/` ichida saqlanadi.

## Mazmunni yangilash

- `backend/data/` papkasidagi `.txt` fayllarida kalitdan keyin o‘zbek, rus, xitoy, turkman, ingliz va qozoq tillaridagi matnlar keladi.
- «Loyiha haqida» sahifasining shabloni `frontend/templates/about-template.html` faylida, uslublari `frontend/public/about.css` faylida saqlanadi.
- Sana, toifa, manba va rasm fayli `backend/build.mjs` faylida beriladi.
- Loyiha papkasida `node backend/build.mjs` buyrug‘ini ishga tushiring. Buyruq bosh sahifa, «Loyiha haqida» va strategiya sahifalarini `frontend/public/` ichida qayta yaratadi.
- `main` yangilanganda GitHub Actions sahifalarni qayta yig‘adi va `frontend/public/` papkasini GitHub Pages orqali e’lon qiladi.

## Yangiliklarni avtomatik yangilash

GitHub Actions har olti soatda TIQXMMI, Oliy ta’lim, fan va innovatsiyalar vazirligi hamda Suv xo‘jaligi vazirligining rasmiy yangiliklarini tekshiradi. Har bir xabar asl sarlavha, nashr sanasi va rasmiy sahifaga havola bilan chiqadi. Manba vaqtincha javob bermasa, undan oldin yuklangan xabarlar ko‘rsatiladi.

Mahalliy yangilash uchun `node backend/update-news.mjs`, so‘ng `node backend/build.mjs` buyrug‘ini ishga tushiring.

Yozuvlar va suratlar rasmiy manbalariga bog‘langan. Foto kreditlari saytning quyi qismida keltirilgan.

## «Loyiha haqida» matnlarini tahrirlash

1. `backend/data/about.txt` faylini oching. Hozirgi matnlardan namuna sifatida foydalaning. Har qatordagi birinchi ustun kalit, undan keyingi olti ustun o‘zbek, rus, soddalashtirilgan xitoy, turkman, ingliz va qozoq tillaridagi matnlardir. Masalan:

   ```text
   aboutMission|Loyihaning maqsadi|Цель проекта|项目宗旨|Taslamanyň maksady|Our purpose|Жобаның мақсаты
   ```

2. Kalitni qoldirib, kerakli til ustunidagi matnni almashtiring. Har bir tarjimani bitta qatorda yozing va barcha olti ustunni to‘ldiring. `|` belgisi ustunlarni ajratadi, `#` bilan boshlangan qatorlar esa izoh hisoblanadi.
3. Loyiha nomi ostidagi katta sarlavha uchun `aboutHeadline`, qisqa ta’rif uchun `aboutDesc`, loyiha maqsadi uchun `aboutPurpose` va auditoriya uchun `aboutAudience` qatorini tahrirlang. Kartalar matni `aboutProjects`, `aboutReforms` va `aboutLibrary` qatorlarida. Menyu yoki boshqa bo‘limlar bilan umumiy yozuvlar `backend/data/ui.txt` faylida saqlanadi.
4. `node backend/build.mjs` buyrug‘ini bajaring va `frontend/public/about.html` faylini brauzerda oching. Qolgan versiyalarni til almashtirgichdan tekshiring. Keyingi build hosil qilingan HTML fayllarini qayta yozadi, shuning uchun matnni tarjima fayllarida saqlang.
