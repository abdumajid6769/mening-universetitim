export const checkedAt = "2026-12-02";
const nationwide = "O‘zbekiston";
const lexuz = "LexUZ";
const ministry = "Suv xo‘jaligi vazirligi";

function source(url, label, published, name, type) {
  return { url, label, published, name, type, checkedAt };
}

function statute(id, date, published, historicalUrl, currentUrl, number, kind, title, fields, status) {
  return {
    id,
    reform: { date, kind: "document", region: nationwide, referenceNumber: number, ...fields },
    sources: [source(historicalUrl, `${number} · dastlabki matn`, published, lexuz, "law"), ...(status?.sources ?? [])],
    document: {
      title, number, kind, currentUrl, legalStatus: status?.legalStatus ?? "unmarked",
      status: status?.text ?? "LexUZ matnida hujjat to‘liq kuchini yo‘qotgan deb belgilanmagan. Tarixiy sharh dastlabki matnga tayangan.",
    },
  };
}

const digitalization = statute("pf-183", "2025-10-13", "2025-10-15", "https://www.lex.uz/acts/-7775508?ONDATE=15.10.2025+00", "https://lex.uz/docs/-7775508", "PF-183", "decree", "Suv sohasini raqamlashtirish jarayonini yanada jadallashtirish va barqaror rivojlantirish chora-tadbirlari to‘g‘risida", {
  title: "Suv xo‘jaligida raqamlashtirish va monitoring markazi", topics: "management", tags: "suv balansi, monitoring",
  summary: "Prezident farmoni Suv xo‘jaligi vazirligida raqamlashtirish va monitoring markazini tashkil etishni belgiladi.",
  issue: "Suv hisobini raqamlashtirish va obyektlardan keladigan monitoring ma’lumotlarini boshqarish uchun mas’ul tuzilma kerak edi.",
  action: "Markaziy dispetcherlik va suv balansi xizmati negizida alohida davlat muassasasi tuzish belgilandi.",
  outcome: "Vazirlikning 12-dekabrdagi axborotida markaz tashkil etilgani bildirildi. Farmondagi 2026-yil budjet topshirig‘ining amaldagi sarfi haqida o‘sha axborotda ma’lumot berilmagan.",
});
digitalization.sources.push(source("https://gov.uz/oz/suvchi/news/view/110158", "Suv xo‘jaligi vazirining parlamentdagi axboroti", "2025-12-12", ministry, "report"));
digitalization.metric = {
  id: "digital-water-budget-plan-2026", label: "Suv xo‘jaligini raqamlashtirish uchun budjet topshirig‘i", kind: "target", classification: "plan",
  value: "50", unit: "mlrd so‘m", period: "2026-yil Davlat budjeti parametrlarini shakllantirish", scope: "Yillik reja", yearFrom: "2026", yearTo: "2026",
  methodology: "Farmonda 2026-yil budjet parametrlarini shakllantirishda nazarda tutish topshirilgan summa. U raqamlashtirish tadbirlari va markaz faoliyatini qamraydi.",
};

export const expansion = [
  {
    id: "2016-suv-tarmoqlari-sarmoya",
    reform: {
      date: "2016-12-07", kind: "result", region: nationwide, topics: "drinking,cooperation", tags: "xorijiy sarmoya, saylangan Prezident",
      title: "Ichimlik suvi tarmoqlariga jalb qilingan sarmoya haqida ma’ruza",
      summary: "Saylangan Prezident Konstitutsiya kuniga bag‘ishlangan ma’ruzada ichimlik suvi tarmoqlari uchun xorijiy sarmoya jalb qilinganini bildirdi.",
      issue: "Qishloqlarni ichimlik suvi bilan ta’minlash hamda tuman va shaharlardagi tarmoqlarni yangilash uchun mablag‘ talab etilgan.",
      action: "Ma’ruzada «Sog‘lom ona va bola yili» davlat dasturi doirasida xorijiy sarmoya jalb qilish ishlari tilga olindi.",
      outcome: "7-dekabrga kelib 100 million AQSh dollari jalb qilingani ma’lum qilindi. Ma’ruzaning ushbu qismida foydalanishga topshirilgan tarmoqlar hajmi ko‘rsatilmagan.",
    },
    sources: [source("https://president.uz/oz/lists/view/2", "7-dekabrdagi Konstitutsiya kuni ma’ruzasi", "2016-12-07", "Prezident matbuot xizmati", "report")],
  },
  statute("pq-2731", "2017-01-18", "2017-01-30", "https://lex.uz/docs/-3099705?ONDATE=30.01.2017+00", "https://lex.uz/docs/-3099705", "PQ-2731", "decision", "2017–2021-yillarda Orolbo‘yi mintaqasini rivojlantirish Davlat dasturi to‘g‘risida", {
    title: "Orolbo‘yi dasturida ichimlik suvi va kanalizatsiya", region: "Orolbo‘yi", topics: "aral,drinking", tags: "davlat dasturi, sanitariya",
    summary: "Prezident qarori bilan qabul qilingan hududiy dasturda ichimlik suvi va kanalizatsiyani yaxshilash ko‘zda tutildi.",
    issue: "Orolbo‘yida toza ichimlik suvi qamrovi va sanitariya xizmatlarini yaxshilash zarur edi.",
    action: "Suv ta’minoti va kanalizatsiya tizimlarini rivojlantirish hududiy dasturning ustuvor vazifalariga kiritildi.",
    outcome: "Dastlabki qaror dastur vazifalarini belgilaydi. Yakuniy ijro ko‘rsatkichlari ushbu matnda keltirilmagan.",
  }, { legalStatus: "unmarked", text: "Dastur 2017–2021-yillarga mo‘ljallangan. LexUZda qarorning ayrim bandlari va ilovalari kuchini yo‘qotgani ko‘rsatilgan." }),
  statute("pq-3286", "2017-09-25", "2017-09-26", "https://www.lex.uz/acts/3356821?ONDATE=26.09.2017+00", "https://lex.uz/docs/-3356821", "PQ-3286", "decision", "Suv obyektlarini muhofaza qilish tizimini yanada takomillashtirish chora-tadbirlari to‘g‘risida", {
    title: "Daryo o‘zanlari va qirg‘oqlarini muhofaza qilish", topics: "irrigation,management", tags: "daryo o‘zani, qirg‘oq, qum-shag‘al",
    summary: "Prezident qarori daryo o‘zanlarida ishlash va qirg‘oqlarni muhofaza qilish tartibini belgiladi.",
    issue: "O‘zanlarni noqonuniy qazish suv obyektlariga va ularga yaqin infratuzilmaga zarar yetkazishi mumkin edi.",
    action: "O‘zanlarni tozalash, qirg‘oqlarni mustahkamlash va foydali qazilmalarni olish ishlarida ekologik hamda xavfsizlik talablarini qo‘llash belgilandi.",
    outcome: "Qaror muhofaza choralarini belgilaydi. Ushbu yozuvda ishlar yakuni bo‘yicha ko‘rsatkich keltirilmagan.",
  }),
  statute("pq-4040", "2018-11-30", "2018-11-30", "https://lex.uz/docs/-4087011?ONDATE=30.11.2018+00", "https://lex.uz/docs/-4087011", "PQ-4040", "decision", "O‘zbekiston Respublikasida ichimlik suvi ta’minoti va kanalizatsiya tizimlarini rivojlantirish bo‘yicha qo‘shimcha chora-tadbirlar to‘g‘risida", {
    title: "Suv va kanalizatsiya obyektlarining 2019-yilgi manzilli dasturi", topics: "drinking", tags: "qurilish, rekonstruksiya, davlat budjeti",
    summary: "Prezident qarori 2019-yil budjeti doirasida suv va kanalizatsiya obyektlarini qurish hamda rekonstruksiya qilish dasturini tasdiqladi.",
    issue: "Ichimlik suvi va oqova suv tizimlarini tiklash uchun loyiha va moliyalashtirishni hududlar kesimida belgilash zarur edi.",
    action: "Manzilli dastur va hududiy jadvallar tasdiqlandi. Ularda qurish yoki rekonstruksiya qilish rejalashtirilgan obyektlar ko‘rsatildi.",
    outcome: "Qaror ilovalari rejalashtirilgan ishlarni ko‘rsatadi. Obyektlar qabul qilingani bo‘yicha alohida ijro hujjati kerak.",
  }, { legalStatus: "unmarked", text: "PQ-343ning 19-ilovasiga ko‘ra, 17-bandning ikkinchi xatboshisi va «a» kichik bandi 2024-yil 1-yanvardan kuchini yo‘qotgan. LexUZda butun qaror kuchini yo‘qotgan deb belgilanmagan." }),
  statute("pf-5883", "2019-11-26", "2019-11-27", "https://lex.uz/uz/docs/-4611198?ONDATE=27.11.2019+00", "https://lex.uz/uz/docs/-4611198", "PF-5883", "decree", "Aholining ichimlik suvi bilan ta’minlanganlik darajasini oshirish va uning sifatini yaxshilash uchun O‘zbekiston Respublikasining suv resurslarini boshqarishni takomillashtirish chora-tadbirlari to‘g‘risida", {
    title: "Ichimlik suvi korxonalarini qayta tashkil etish", topics: "drinking,management", tags: "O‘zsuvta’minot, hududiy korxonalar",
    summary: "Prezident farmoni suv ta’minoti korxonalarini qayta tashkil etish va tarmoq boshqaruvini muvofiqlashtirish tartibini belgiladi.",
    issue: "Ichimlik suvi sifati va xavfsizligini kuzatish hamda mas’ul idoralar ishini muvofiqlashtirishni yaxshilash zarur edi.",
    action: "Farmon hududiy unitar korxonalarni qayta tashkil etish hamda ularning davlat ulushi va aktivlarini «O‘zsuvta’minot» AJ kapitalini shakllantirish uchun o‘tkazishni belgiladi.",
    outcome: "Farmon boshqaruv va mulkchilik bo‘yicha choralarni hujjatlashtiradi. Ichimlik suvi qamrovidagi o‘zgarish ushbu manbada o‘lchanmagan.",
  }),
  statute("pf-6074", "2020-09-25", "2020-09-26", "https://lex.uz/acts/-5017983?ONDATE=26.09.2020+00", "https://lex.uz/acts/-5017983", "PF-6074", "decree", "Ichimlik suvi ta’minoti va oqova suv tizimini yanada takomillashtirish hamda sohadagi investitsiya loyihalari samaradorligini oshirish chora-tadbirlari to‘g‘risida", {
    title: "Ichimlik suvi loyihalarida uy xo‘jaligigacha ulanish", topics: "drinking,management", tags: "investitsiya, suv hisoblagichi",
    summary: "Prezident farmonida ichimlik suvi loyihalari tarmoqni uy xo‘jaligigacha yetkazish va hisoblagich o‘rnatishni qamrashi belgilandi.",
    issue: "Suv loyihalarida xonadonlarning tarmoqqa ulanishi va suv sarfini hisobga olishni ta’minlash zarur edi.",
    action: "2020-yil 1-oktabrdan qo‘llanadigan tartibda loyihalar tarmoqni uy xo‘jaligigacha yetkazishni va hisoblagich o‘rnatishni nazarda tutishi belgilandi. Tarmoqni uy xo‘jaligigacha yetkazish xarajati loyiha mablag‘idan qoplanishi belgilandi.",
    outcome: "Hujjat investitsiya loyihalari uchun talablarni belgilaydi. Ulangan xonadonlar soni bo‘yicha natija ushbu bandda berilmagan.",
  }),
  statute("pf-6200", "2021-04-06", "2021-04-07", "https://www.lex.uz/acts/-5360449?ONDATE=07.04.2021+00", "https://lex.uz/acts/-5360449", "PF-6200", "decree", "Suv resurslaridan foydalanish sohasida davlat boshqaruvi va nazorat tizimini yanada takomillashtirish hamda suv xo‘jaligi obyektlari xavfsizligini ta’minlash chora-tadbirlari to‘g‘risida", {
    title: "Gidrotexnika inshootlari xavfsizligi bo‘yicha nazorat", topics: "management,irrigation", tags: "suv ombori, inspeksiya, ekspertiza",
    summary: "Prezident farmoni xavf darajasi yuqori suv xo‘jaligi obyektlaridan foydalanish va ularning xavfsizligini nazorat qilishni takomillashtirish choralarini belgiladi.",
    issue: "Suv omborlari va xavfi yuqori boshqa obyektlarni ishlatishda ishonchlilik va texnik nazoratni kuchaytirish zarur edi.",
    action: "Inspeksiyani Vazirlar Mahkamasi huzurida qayta tashkil etish belgilandi. Xavf darajasi yuqori obyektlar bo‘yicha inspeksiyaga mahalliy va xorijiy mutaxassislarni ekspert sifatida jalb qilish huquqi berildi.",
    outcome: "Farmonda nazorat choralari ko‘rsatilgan. PF-101 ushbu farmonni kuchini yo‘qotgan hujjatlar ro‘yxatiga kiritgan.",
  }, { legalStatus: "repealed", text: "2023-yil 21-iyundan kuchini yo‘qotgan. PF-101 farmonining 6-ilovasida ro‘yxatga kiritilgan.",
    sources: [source("https://lex.uz/uz/docs/-6508429?ONDATE=21.06.2023+00", "PF-101 · kuchini yo‘qotgan hujjatlar ro‘yxati", "2023-06-21", lexuz, "law")], }),
  statute("orq-784", "2022-07-22", "2022-07-23", "https://www.lex.uz/mact/-6126864?ONDATE=24.10.2022+00", "https://lex.uz/uz/acts/-6126864", "O‘RQ-784", "law", "Ichimlik suvi ta’minoti va oqova suvlarni chiqarib yuborish to‘g‘risida", {
    title: "Ichimlik suvi va oqova suv xizmatlariga oid qonun", topics: "drinking,management", tags: "iste’molchi, xizmat ko‘rsatuvchi, qonun",
    summary: "Parlament palatalari ko‘rib chiqqan va Prezident imzolagan qonun ichimlik suvi hamda oqova suv xizmatlari sohasidagi munosabatlarni tartibga soldi.",
    issue: "Suv ta’minoti va oqova suv xizmatida mas’uliyat, huquq va majburiyatlarni qonun darajasida belgilash zarur edi.",
    action: "Qonun xizmat ko‘rsatuvchi va iste’molchi munosabatlarini, davlat organlari vakolatlarini hamda xizmatning umumiy talablarini belgiladi.",
    outcome: "Prezident qonunni 2022-yil 22-iyulda imzolagan. Qonun 23-iyulda e’lon qilingan va LexUZ ma’lumotiga ko‘ra 24-oktabrda kuchga kirgan.",
  }),
  statute("pq-343", "2023-10-24", "2023-10-31", "https://www.lex.uz/docs/-6648585?ONDATE=31.10.2023+00", "https://lex.uz/docs/-6648585", "PQ-343", "decision", "Ichimlik suv ta’minoti va oqova suv tizimini yanada takomillashtirish bo‘yicha qo‘shimcha chora-tadbirlar to‘g‘risida", {
    title: "Suv ta’minoti og‘ir mahallalar uchun 2024–2026-yillar dasturi", topics: "drinking,management", tags: "mahalla, hisoblagich, yo‘l xaritasi",
    summary: "Prezident qarori ichimlik suvi ta’minoti og‘ir mahallalar uchun dastur va sohaga oid yo‘l xaritasini tasdiqladi.",
    issue: "Markazlashgan ichimlik suvi qamrovi past mahallalarda tarmoq va xonadonlarga ulanishni yaxshilash zarur edi.",
    action: "Dasturlarga mahallalarda suv ta’minotini yaxshilash, tarmoqlarni xonadonlargacha yetkazish hamda hisoblagichlarni o‘rnatish jadvallari kiritildi.",
    outcome: "Dastlabki qaror rejalashtirilgan ishlarni belgilaydi. U ishlarning amalda bajarilgan hajmi to‘g‘risidagi hisobotni o‘z ichiga olmaydi.",
  }),
  statute("pq-5-2024", "2024-01-05", "2024-01-08", "https://lex.uz/uz/docs/-6734972?ONDATE=08.01.2024+00", "https://lex.uz/uz/docs/-6734972", "PQ-5", "decision", "Quyi bo‘g‘inda suv resurslarini boshqarish tizimini takomillashtirish hamda suv resurslaridan foydalanish samaradorligini oshirish chora-tadbirlari to‘g‘risida", {
    title: "Tumanlarda suv yetkazib berish va suv hisobi", topics: "management,irrigation", tags: "Suv hisobi, tuman Kengashi, suv olish limiti",
    summary: "Prezident qarori quyi bo‘g‘indagi suv xizmatlarini va sug‘orish uchun suv olish limitlarini boshqarishni qayta tartibga soldi.",
    issue: "Sug‘orish suvini tuman va iste’molchi kesimida taqsimlash hamda hisobga olishni yaxshilash kerak edi.",
    action: "Tuman Kengashlari sug‘orish uchun suv olish limitlarini tasdiqlashi belgilandi. Yo‘l xaritasiga ko‘ra, 2025-yildan limitlar va suv tejovchi texnologiyalar hamda o‘lchash uskunalari orqali foydalanilgan suv hajmi «Suv hisobi» tizimiga kiritib boriladi.",
    outcome: "Qarorning dastlabki matni tashkiliy talablarni belgilaydi. U hisobga olingan yoki tejalgan suv hajmini tasdiqlamaydi.",
  }),
  digitalization,
  {
    id: "2026-kuzgi-kanallar-rejasi",
    reform: {
      date: "2026-11-01", kind: "target", region: nationwide, topics: "irrigation", tags: "kuzgi-qishki mavsum, kanal, ta’mirlash",
      title: "Kanallarni kuzgi-qishki mavsumda tozalash rejasi",
      summary: "Suv xo‘jaligi vazirligi va uning tizimida 1-noyabrdan irrigatsiya obyektlarini tayyorlash tadbirlari boshlandi. Vazirlik rejani 10-noyabrda yoritdi.",
      issue: "Irrigatsiya va melioratsiya obyektlarini keyingi sug‘orish mavsumiga tayyorlash kerak edi.",
      action: "Vazirlik kuzgi-qishki tadbirlar doirasida kanallarni tozalash va gidrotexnika inshootlarini ta’mirlash ishlarini rejalashtirdi.",
      outcome: "10-noyabrdagi axborotda tozalash rejalashtirilgan kanal uzunligi berilgan. Bajarilgan ishlar hajmi ushbu axborotda ko‘rsatilmagan.",
    },
    sources: [source("https://gov.uz/oz/suvchi/news/view/245445", "Kuzgi-qishki tadbirlar rejasi", "2026-11-10", ministry, "announcement")],
    metric: {
      id: "winter-canal-cleaning-plan-2026", label: "Tozalash rejalashtirilgan kanallar uzunligi", kind: "target", classification: "plan", value: "1477", unit: "km",
      period: "2026–2027-yillar kuzgi-qishki mavsumi", scope: "Ko‘p yillik reja", yearFrom: "2026", yearTo: "2027",
      methodology: "Vazirlik e’lon qilgan tadbirlar rejasida tozalanishi ko‘zda tutilgan kanallarning umumiy uzunligi.",
    },
  },
  {
    id: "2026-on-oy-suv-tejalishi",
    reform: {
      date: "2026-11-19", kind: "result", region: "Qoraqalpog‘iston Respublikasi va viloyatlar", topics: "saving,irrigation,management", tags: "suv tejalishi, qisman davr, matbuot anjumani",
      title: "Vazirlikning 2026-yil yanvar–oktabr suv tejash hisoboti",
      summary: "Suv xo‘jaligi vazirligi matbuot anjumanida yilning o‘n oyi bo‘yicha suv tejalishi ko‘rsatkichini taqdim etdi.",
      issue: "Suv tejash tadbirlarining mavsum davomida qancha suvni tejashga yordam berganini hisobga olish kerak edi.",
      action: "Hisobotda texnologiyalar, kanallarni betonlash, raqamlashtirish va agrotexnik tadbirlar hisobga olingan.",
      outcome: "Vazirlik 2026-yil yanvar–oktabrida 10,69 mlrd m³ suv tejalganini bildirdi. 10-noyabrdagi vazirlik maqolasida ayni ko‘rsatkich keltirilgan.",
    },
    sources: [
      source("https://gov.uz/oz/suvchi/news/view/249915", "19-noyabrdagi suv xo‘jaligi matbuot anjumani", "2026-11-19", ministry, "report"),
      source("https://gov.uz/oz/suvchi/news/view/245786", "Suv tejalishining tadbirlar kesimidagi hisoboti", "2026-11-10", ministry, "report"),
    ],
    metric: {
      id: "ten-month-saving-2026", label: "Vazirlik bildirgan tejalgan suv hajmi", kind: "result", classification: "reporting", value: "10.69", unit: "mlrd m³",
      period: "2026-yil yanvar–oktabr", scope: "Qisman davr", yearFrom: "2026", yearTo: "2026", periodStart: "2026-01-01", periodEnd: "2026-10-31",
      methodology: "Vazirlikning Qoraqalpog‘iston va viloyatlar bo‘yicha hisobi. Ikkinchi manba tadbirlar kesimini beradi. Manbalarda hisoblash formulasi va mustaqil o‘lchov usuli berilmagan.",
    },
  },
];
