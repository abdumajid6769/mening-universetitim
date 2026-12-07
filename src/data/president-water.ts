import type { Biography, Reform, Source } from "@/types/president-water";

export const coverage = { from: 2016, to: 2026, through: "2026-12-02", checked: "2026-12-02", updated: "2026-12-02" };

const uzbekistan = "O‘zbekiston";
const inForce = "LexUZda kuchini yo‘qotgan deb belgilanmagan.";

function source(name: string, url: string, published: string | null): Source {
  return { name, url, published, verification: "verified" };
}

function legislation(id: number, published: string | null, revision?: string) {
  const url = `https://lex.uz/uz/docs/-${id}`;
  return source("LexUZ", revision ? `${url}?ONDATE=${revision}+00` : url, published);
}

function document(title: string, number: string, id: number, status = inForce): NonNullable<Reform["document"]> {
  return { title, number, currentUrl: `https://lex.uz/uz/docs/-${id}`, status };
}

const coverageSource = source("Prezident rasmiy sayti", "https://president.uz/oz/lists/view/8901", "2026-02-03");
const report2025 = source("Suv xo‘jaligi vazirligi", "https://api-portal.gov.uz/uploads/25/2026/02/28/70c6fde2-bf4e-1b1a-81fc-07967e3068bb_media_.pdf#page=1", null);
const autumnReport = source("Suv xo‘jaligi vazirligi", "https://gov.uz/oz/suvchi/news/view/236619", "2026-10-22");

export const biography: Biography = {
  fullName: "Shavkat Miromonovich Mirziyoyev",
  intro: "Davlat xizmatiga o‘tishdan oldin irrigatsiya va qishloq xo‘jaligi muhandisligi bo‘yicha ta’lim olgan. Hokim va Bosh vazir lavozimlarida ishlagan.",
  birthplace: "Jizzax viloyati, Zomin tumani",
  birthDate: "1957-07-24",
  education: "1981-yilda Toshkent irrigatsiya va qishloq xo‘jaligini mexanizatsiyalash muhandislari institutini tamomlagan.",
  specialty: "Muhandis-mexanik, texnika fanlari nomzodi, dotsent.",
  source: source("Prezidentning rasmiy tarjimayi holi", "https://president.uz/oz/pages/view/biography", null),
  career: [
    { period: "1981-yildan", text: "O‘zi tamomlagan institutda ilmiy xodim, o‘qituvchi va o‘quv ishlari bo‘yicha prorektor bo‘lib ishlagan." },
    { period: "1990-yil", text: "Respublika Oliy Sovetiga deputat etib saylangan va Mandat komissiyasiga raislik qilgan." },
    { period: "1992–2003-yillar", text: "1992-yilda Mirzo Ulug‘bek tumani hokimi etib tayinlangan. 1996–2001-yillarda Jizzax, 2001–2003-yillarda Samarqand viloyati hokimi bo‘lgan." },
    { period: "1995–2003-yillar", text: "Oliy Majlis deputati sifatida faoliyat yuritgan." },
    { period: "2003–2016-yillar", text: "O‘zbekiston Respublikasi Bosh vaziri. 2005, 2010 va 2015-yillarda lavozimga qayta tasdiqlangan." },
  ],
  presidency: [
    { date: "2016-09-08", text: "Parlament Prezident vazifasi va vakolatlarini vaqtincha bajarishni amaldagi Bosh vazir Shavkat Mirziyoyevga yukladi." },
    { date: "2016-12-04", text: "Prezident saylovida g‘olib bo‘ldi." },
    { date: "2016-12-14", text: "Qasamyod qildi va Prezident lavozimiga rasman kirishdi." },
    { date: "2021-11-06", text: "24-oktabrdagi saylovdan keyin Prezident sifatida qasamyod qildi.", source: source("Prezident rasmiy sayti", "https://president.uz/oz/lists/view/4742", "2021-11-06") },
    { date: "2023-07-14", text: "Muddatidan ilgari o‘tkazilgan saylovdan so‘ng Prezident lavozimiga kirishdi.", source: source("Prezident rasmiy sayti", "https://president.uz/oz/lists/view/6485", "2023-07-14") },
  ],
};

export const reforms: Reform[] = [
  {
    id: "pq-2910", date: "2017-04-20", kind: "document", topics: ["drinking"], region: "O‘zbekiston, jumladan Qoraqalpog‘iston va dasturda ko‘rsatilgan viloyatlar", tags: ["kanalizatsiya", "vodoprovod"],
    title: "Ichimlik suvi va oqova suv tizimlari dasturi",
    summary: "Aholi punktlarida ichimlik suvi tarmoqlari va kanalizatsiya tizimlarini yangilash uchun 2017–2021-yillarga mo‘ljallangan dastur qabul qilindi.",
    details: {
      issue: "Ayrim aholi punktlarida, jumladan Orolbo‘yi va boshqa hududlarda sifatli ichimlik suviga doimiy kirish muammosi saqlanib qolgan edi.",
      action: "Qaror tarmoqlarni qurish va rekonstruksiya qilish, suv ta’minoti obyektlarini ro‘yxatga olish va ular bo‘yicha elektron baza yaratishni nazarda tutdi.",
      outcome: "Dastur davri 2021-yilda tugagan. Qarorning e’lon qilingan matni dastur topshiriqlari va rejalashtirilgan ishlarni bayon qiladi.",
    },
    source: source("Prezident rasmiy sayti", "https://president.uz/oz/lists/view/426", "2017-04-21"),
    document: document("2017–2021-yillarda ichimlik suvi ta’minoti va kanalizatsiya tizimlarini kompleks rivojlantirish hamda modernizatsiya qilish dasturi to‘g‘risida", "PQ-2910", 3174685, `${inForce} Dastur davri 2021-yilda tugagan.`),
  },
  {
    id: "pf-5330", date: "2018-02-12", kind: "document", topics: ["management"], region: uzbekistan, tags: ["vazirlik", "davlat boshqaruvi"],
    title: "Alohida Suv xo‘jaligi vazirligi tashkil etildi",
    summary: "Farmon avval bir idorada jamlangan qishloq xo‘jaligi va suv xo‘jaligi boshqaruvini ikki vazirlikka ajratdi.",
    details: {
      issue: "Qishloq va suv xo‘jaligida davlat boshqaruvini qayta tashkil etish masalasi qo‘yildi.",
      action: "Avvalgi Qishloq va suv xo‘jaligi vazirligi negizida Qishloq xo‘jaligi vazirligi hamda alohida Suv xo‘jaligi vazirligini tashkil etish belgilandi.",
      outcome: "Farmon sohaning alohida boshqaruv organiga o‘tishidagi tarixiy hujjat bo‘lib, 2022-yil 8-iyuldan kuchini yo‘qotgan.",
    },
    source: legislation(3586971, null),
    document: document("Qishloq va suv xo‘jaligini davlat tomonidan boshqarish tizimini tubdan takomillashtirishga doir tashkiliy chora-tadbirlar to‘g‘risida", "PF-5330", 3586971, "2022-yil 8-iyuldan kuchini yo‘qotgan."),
  },
  {
    id: "pq-4499", date: "2019-10-25", kind: "document", topics: ["saving"], region: uzbekistan, tags: ["subsidiya", "tomchilatib sug‘orish"],
    title: "Suv tejovchi sug‘orish uchun rag‘batlar kengaytirildi",
    summary: "Suv tejovchi texnologiyalarni o‘rnatish xarajatlarining bir qismini qoplash mexanizmi kengaytirildi.",
    details: {
      issue: "Fermer va boshqa qishloq xo‘jaligi ishlab chiqaruvchilariga suv tejovchi uskunalarni joriy etishda moliyaviy ko‘mak kerak edi.",
      action: "Dastlabki tahrir subsidiya miqdorini ekin turi va yer sifatiga qarab hisoblash tartibini belgiladi.",
      outcome: "Qaror rag‘batlantirish shartlarini belgilaydi. To‘langan subsidiyalar va amalda qamrab olingan maydon bo‘yicha davriy hisobot talab qilinadi.",
    },
    source: legislation(4568384, "2019-10-26", "26.10.2019"),
    document: document("Qishloq xo‘jaligida suv tejovchi texnologiyalarni joriy etishni rag‘batlantirish mexanizmlarini kengaytirish chora-tadbirlari to‘g‘risida", "PQ-4499", 4568384, `${inForce} Ayrim bandlari va ikkala ilovasi kuchini yo‘qotgan.`),
  },
  {
    id: "pf-6024", date: "2020-07-10", kind: "document", topics: ["management", "irrigation", "saving"], region: uzbekistan, tags: ["konsepsiya", "aqlli suv", "smart water"],
    title: "Suv xo‘jaligini rivojlantirish konsepsiyasi",
    summary: "2020–2030-yillarga mo‘ljallangan konsepsiyada infratuzilma, suv hisobi va tejamkor sug‘orish bo‘yicha ustuvor yo‘nalishlar belgilandi.",
    details: {
      issue: "Suv resurslariga bosim, infratuzilmaning eskirishi va suv hisobining aniqligi uzoq muddatli yondashuvni talab qilgan.",
      action: "Dastlabki tahrirda suv hisobiga «Aqlli suv» texnologiyalarini kiritish va irrigatsiya infratuzilmasini yangilash belgilandi.",
      outcome: "Konsepsiya maqsadlar va bosqichlarni belgilaydi. Amalga oshirilgan ishlar bo‘yicha ijro hisobotlari alohida baholanadi.",
    },
    source: legislation(4892953, "2020-07-11", "11.07.2020"),
    document: document("O‘zbekiston Respublikasi suv xo‘jaligini rivojlantirishning 2020–2030-yillarga mo‘ljallangan konsepsiyasini tasdiqlash to‘g‘risida", "PF-6024", 4892953),
  },
  {
    id: "pq-5005", date: "2021-02-24", kind: "document", topics: ["irrigation", "management"], region: uzbekistan, tags: ["strategiya", "nasos", "melioratsiya"],
    title: "Suv resurslari va irrigatsiya bo‘yicha uch yillik strategiya",
    summary: "2021–2023-yillarda suv resurslarini boshqarish va irrigatsiyani rivojlantirish bo‘yicha strategiya tasdiqlandi.",
    details: {
      issue: "Uzoq muddatli konsepsiyaning dastlabki bosqichi uchun bajariladigan ishlar va ko‘rsatkichlarni aniqlash zarur edi.",
      action: "Strategiya sug‘orish va melioratsiya tarmoqlarini yaxshilash hamda suv hisobiga raqamli vositalarni joriy etish choralarini belgiladi.",
      outcome: "Strategiya davri 2023-yilda tugagan. Hujjatda ko‘rsatilgan maqsadlarni baholash uchun ijro ma’lumotlari kerak.",
    },
    source: legislation(5307918, "2021-02-25", "25.02.2021"),
    document: document("O‘zbekiston Respublikasida suv resurslarini boshqarish va irrigatsiya sektorini rivojlantirishning 2021–2023-yillarga mo‘ljallangan strategiyasini tasdiqlash to‘g‘risida", "PQ-5005", 5307918, `${inForce} Strategiya davri 2023-yilda tugagan.`),
  },
  {
    id: "orolboyi-bmt", date: "2021-05-18", kind: "initiative", topics: ["aral", "cooperation"], region: "Orolbo‘yi", tags: ["BMT", "rezolyutsiya", "Orol dengizi"],
    title: "BMT Orolbo‘yi tashabbusini ma’qulladi",
    summary: "BMT Bosh Assambleyasi Orolbo‘yini ekologik innovatsiyalar va texnologiyalar hududiga aylantirish haqidagi rezolyutsiyani qabul qildi.",
    details: {
      issue: "Orol dengizi inqirozi oqibatlari va Orolbo‘yi rivoji uchun xalqaro hamkorlikni kuchaytirish zarurati ko‘tarildi.",
      action: "O‘zbekiston Prezidenti taklif etgan rezolyutsiya ekologik innovatsiyalar va texnologiyalar bo‘yicha Orolbo‘yiga xalqaro e’tiborni jalb qildi.",
      outcome: "Prezident sayti qaror 18-may kuni bir ovozdan ma’qullanganini xabar qildi.",
    },
    source: source("Prezident rasmiy sayti", "https://president.uz/oz/lists/view/4373", "2021-05-18"),
    referenceNumber: "A/RES/75/278",
  },
  {
    id: "pq-144", date: "2022-03-01", kind: "document", topics: ["saving"], region: uzbekistan, tags: ["subsidiya", "yomg‘irlatib sug‘orish", "lazer"],
    title: "Suv tejovchi texnologiyalarni joriy etish tartibi yangilandi",
    summary: "2022-yil uchun sug‘orish texnologiyalari bo‘yicha prognozlar va subsidiyalash choralari belgilandi.",
    details: {
      issue: "Suv tejovchi usullar qamrovini kengaytirish va ularni joriy etishga moliyaviy yordamni tartibga solish masalasi ko‘tarildi.",
      action: "Dastlabki tahrir tomchilatib, yomg‘irlatib va diskret sug‘orish hamda lazerli tekislash bo‘yicha prognozlarni tasdiqladi.",
      outcome: "Ilovadagi gektarlar reja ko‘rsatkichlaridir. Ularning bajarilishini aniqlash uchun 2022-yil ijro hisoboti kerak.",
    },
    source: legislation(5884584, "2022-03-02", "02.03.2022"),
    document: document("Qishloq xo‘jaligida suvni tejaydigan texnologiyalarni joriy etishni yanada takomillashtirish chora-tadbirlari to‘g‘risida", "PQ-144", 5884584),
  },
  {
    id: "hududlar-suv-taminoti", date: "2022-12-05", kind: "initiative", topics: ["irrigation"], region: "Qoraqalpog‘iston va Farg‘ona vodiysi", tags: ["kanal", "Jahon banki", "Beruniy", "To‘rtko‘l", "Ellikqal’a"],
    title: "Qoraqalpog‘iston va Farg‘ona vodiysida sug‘orish loyihalari",
    summary: "Prezidentga ikki hududda sug‘orish suvi ta’minotini yaxshilash bo‘yicha loyihalar taqdim etildi.",
    details: {
      issue: "Qoraqalpog‘iston va Farg‘ona vodiysida ekin maydonlariga suv yetkazishni yaxshilash masalasi ko‘tarildi.",
      action: "Taqdimotda Qoraqalpog‘istonda Jahon banki ishtirokidagi loyihani davom ettirish va tejab qolingan mablag‘ni Beruniy, To‘rtko‘l va Ellikqal’a tumanlariga yo‘naltirish taklif etildi.",
      outcome: "Xabarda 2015-yilda boshlangan loyiha doirasida tiklangan infratuzilma va yangi takliflardan kutilayotgan natijalar alohida bayon qilingan.",
    },
    source: source("Prezident rasmiy sayti", "https://president.uz/oz/lists/view/5750", "2022-12-05"),
  },
  {
    id: "pf-101", date: "2023-06-20", kind: "document", topics: ["management"], region: uzbekistan, tags: ["vazirlik", "ma’muriy islohot", "yo‘l xaritasi"],
    title: "Suv xo‘jaligini boshqarish bo‘yicha yo‘l xaritasi",
    summary: "Farmon Suv xo‘jaligi vazirligining ustuvor vazifalari va suv xo‘jaligi islohotlari yo‘l xaritasini tasdiqladi.",
    details: {
      issue: "Ma’muriy islohot doirasida suv xo‘jaligi organlarining ishlashi va vakolatlarini qayta ko‘rib chiqish zarur edi.",
      action: "Dastlabki tahrirda vazirlikning tashkiliy tuzilmasi, ustuvor faoliyat yo‘nalishlari va yo‘l xaritasi tasdiqlandi.",
      outcome: "Yo‘l xaritasida mas’ullar va vazifalar belgilangan. Tashkiliy ishlarning bajarilishi bo‘yicha ma’lumotlar ijro manbalarida qidiriladi.",
    },
    source: legislation(6508429, "2023-06-21", "21.06.2023"),
    document: document("Ma’muriy islohotlar doirasida suv xo‘jaligi sohasida davlat boshqaruvini samarali tashkil qilish chora-tadbirlari to‘g‘risida", "PF-101", 6508429),
  },
  {
    id: "pf-74", date: "2024-05-07", kind: "document", topics: ["management"], region: uzbekistan, tags: ["suv balansi", "kadastr", "suv hisobi"],
    title: "Yagona suv balansi va davlat suv kadastri",
    summary: "Suv xo‘jaligi vazirligining suv balansini yuritish va suv kadastriga doir ishlarni muvofiqlashtirish vakolatlari belgilandi.",
    details: {
      issue: "Turli suv manbalari bo‘yicha ma’lumot va hisobni yagona tartibda yuritish masalasi ko‘tarildi.",
      action: "Dastlabki tahrirda vazirlik barcha manbalar bo‘yicha suv balansini yurituvchi va davlat suv kadastri ishlarini muvofiqlashtiruvchi organ etib belgilandi.",
      outcome: "Farmon vakolatlarni belgilaydi. Yagona suv balansi va kadastrning amaliy qamrovi ijro ma’lumotlari orqali aniqlanadi.",
    },
    source: legislation(6913766, "2024-05-08", "08.05.2024"),
    document: document("Suv xo‘jaligida zamonaviy boshqaruv tizimini joriy qilish va rivojlantirishning ustuvor yo‘nalishlarini belgilash to‘g‘risida", "PF-74", 6913766),
  },
  {
    id: "qozogiston-suv", date: "2024-08-08", kind: "initiative", topics: ["cooperation"], region: "O‘zbekiston va Qozog‘iston", tags: ["transchegaraviy suv", "Ostona"],
    title: "Qozog‘iston bilan transchegaraviy suv bo‘yicha hamkorlik",
    summary: "Davlat tashrifi yakunida ikki mamlakat suvdan foydalanish va atrof-muhitni muhofaza qilish bo‘yicha hamkorlik yo‘nalishlarini belgiladi.",
    details: {
      issue: "Chegaradan oqib o‘tadigan suv resurslaridan birgalikda foydalanish muzokaralar kun tartibida bo‘ldi.",
      action: "Prezidentlar transchegaraviy suvdan foydalanish bo‘yicha yaqin hamkorlikni davom ettirishga kelishdi.",
      outcome: "Rasmiy xabar muzokara yakunlarini bayon qiladi. Suv taqsimoti bo‘yicha o‘lchangan natija keltirilmagan.",
    },
    source: source("Prezident rasmiy sayti", "https://www.president.uz/oz/lists/view/7452", "2024-08-08"),
  },
  {
    id: "orq-1076", date: "2025-07-30", kind: "document", topics: ["management"], region: uzbekistan, tags: ["Suv kodeksi", "qonun"],
    title: "Suv kodeksi tasdiqlandi",
    summary: "Prezident imzolagan qonun bilan O‘zbekiston Respublikasining Suv kodeksi tasdiqlandi.",
    details: {
      issue: "Suvdan foydalanish va suv resurslarini muhofaza qilish qoidalarini yangi kodeksda jamlash masalasi ko‘tarildi.",
      action: "Qonunchilik palatasi qabul qilgan va Senat ma’qullagan qonun Suv kodeksini tasdiqladi hamda oldingi qonun va ayrim normalarni bekor qildi.",
      outcome: "Qonun 2025-yil 31-oktabrda kuchga kirdi.",
    },
    source: legislation(7655336, "2025-07-30"),
    document: document("O‘zbekiston Respublikasining Suv kodeksini tasdiqlash to‘g‘risida", "O‘RQ-1076", 7655336, `2025-yil 31-oktabrda kuchga kirgan. ${inForce}`),
  },
  {
    id: "pq-250", date: "2025-08-15", kind: "document", topics: ["irrigation", "saving", "management"], region: uzbekistan, tags: ["dastur", "kanal", "rekonstruksiya", "raqamlashtirish"],
    title: "Irrigatsiyani rivojlantirishning 2025–2028-yillar dasturi",
    summary: "Dastur sug‘orish tarmoqlarini qurish va rekonstruksiya qilish, suv tejash hamda sohani raqamlashtirish choralarini belgiladi.",
    details: {
      issue: "Irrigatsiya tarmoqlaridagi yo‘qotishlarni kamaytirish va suv ta’minoti past maydonlarni qisqartirish vazifasi qo‘yildi.",
      action: "Qaror kanallar va sug‘orish tarmoqlariga oid ko‘p yillik ishlarni hamda suv tejovchi texnologiyalar qamrovini oshirishni belgiladi.",
      outcome: "Dastur ko‘rsatkichlari 2025–2028-yillarga belgilangan maqsadlardir. Amalga oshirilgan ishlar bo‘yicha mas’ul vazirlik davriy hisobot beradi.",
    },
    source: legislation(7686130, "2025-08-18"),
    document: document("O‘zbekiston Respublikasida suv resurslarini boshqarish va irrigatsiya sektorini rivojlantirishning 2025–2028-yillarga mo‘ljallangan dasturini tasdiqlash to‘g‘risida", "PQ-250", 7686130),
  },
  {
    id: "irrigatsiya-maqsadi", date: "2025-08-15", kind: "target", topics: ["irrigation"], region: uzbekistan, tags: ["PQ-250", "kanal", "qurilish", "rekonstruksiya"],
    title: "Sug‘orish tarmoqlarini yangilash maqsadi",
    summary: "2025–2028-yillar dasturi irrigatsiya kanallari va sug‘orish tarmoqlarini qurish hamda rekonstruksiya qilish bo‘yicha jami hajmni belgiladi.",
    details: {
      issue: "Suv yetkazib berish tarmoqlarining bir qismini yangilash talab etilgan.",
      action: "PQ-250 qarori bilan tasdiqlangan dasturda rejadagi ish hajmi yillar kesimida ko‘rsatilgan.",
      outcome: "Quyidagi raqam 2025–2028-yillarga mo‘ljallangan jami ish hajmi. Ijro hisobotlari bilan bajarilishi aniqlanadi.",
    },
    source: legislation(7686130, "2025-08-18"),
    referenceNumber: "PQ-250",
    metric: { id: "irrigation-target", value: 2551.5, unit: "km", label: "Qurish va rekonstruksiya qilish rejalashtirilgan tarmoqlar", period: "2025–2028-yillar jami", scope: "Ko‘p yillik reja" },
  },
  {
    id: "suv-tejash-qamrovi", date: "2026-02-03", kind: "result", topics: ["saving"], region: uzbekistan, tags: ["qamrov", "gektar", "foiz", "yig‘ilgan natija"],
    title: "Suv tejovchi texnologiyalar qamrovi haqida axborot",
    summary: "Prezidentga taqdimotda tejamkor texnologiyalar joriy etilgan maydonlar va ularning sug‘oriladigan yerlardagi ulushi haqida axborot berildi.",
    details: {
      issue: "Suvdan foydalanish samaradorligini oshirish va tejamkor usullar qamrovini kengaytirish masalalari ko‘rib chiqildi.",
      action: "Taqdimotda amaldagi qamrov haqida axborot berildi va uni kengaytirish takliflari muhokama qilindi.",
      outcome: "Raqam 3-fevralda e’lon qilingan jami qamrov holatini bildiradi.",
    },
    source: coverageSource,
    metric: { id: "saving-coverage", value: 2.6, unit: "mln gektar", share: 60, label: "Suv tejovchi texnologiyalar joriy qilingan maydon", period: "2026-yil 3-fevralda e’lon qilingan holat", scope: "Jami qamrov" },
  },
  {
    id: "pq-47", date: "2026-02-05", kind: "document", topics: ["saving", "management"], region: uzbekistan, tags: ["subsidiya", "kredit", "suv nazorati"],
    title: "Suvdan foydalanish samaradorligini oshirish choralari",
    summary: "Qarorda tejovchi texnologiyalarni kengaytirish, moliyaviy ko‘mak va davlat nazoratini takomillashtirish belgilandi.",
    details: {
      issue: "Suvdan samarali foydalanishni oshirish uchun texnologiyalar qamrovi va moliyaviy ko‘makni kengaytirish masalasi qo‘yildi.",
      action: "2026–2028-yillar uchun qamrov maqsadi va 2026-yil uchun kredit hamda subsidiya choralari belgilandi.",
      outcome: "Qarordagi raqamlar maqsadli ko‘rsatkich va moliyalashtirish rejalarini ifodalaydi.",
    },
    source: legislation(8036872, "2026-02-06"),
    document: document("Suv resurslaridan foydalanish samaradorligini oshirish bo‘yicha qo‘shimcha chora-tadbirlar to‘g‘risida", "PQ-47", 8036872),
  },
  {
    id: "toqqiz-oy-2026", date: "2026-10-22", kind: "result", topics: ["saving", "irrigation"], region: uzbekistan, tags: ["to‘qqiz oy", "lazerli tekislash", "tomchilatib sug‘orish"],
    title: "Vazirlik 2026-yilning to‘qqiz oyi bo‘yicha natijalarni e’lon qildi",
    summary: "Hisobot suv tejash tadbirlari, sug‘orish tarmoqlarini yangilash va suv hisobini raqamlashtirish bo‘yicha bajarilgan ishlarni qamrab oldi.",
    details: {
      issue: "Dalalarga suv yetkazishda yo‘qotishlarni kamaytirish va sug‘orish usullarini yaxshilash vazifasi qo‘yilgan.",
      action: "Vazirlik to‘qqiz oyda tomchilatib va yomg‘irlatib sug‘orish hamda lazerli tekislash kabi ishlar bajarilganini ma’lum qildi.",
      outcome: "Hisobotdagi maydon 2026-yilning dastlabki to‘qqiz oyida amalga oshirilgan texnologiyalar va tadbirlarni qamrab oladi.",
    },
    source: autumnReport,
    metric: { id: "nine-month-work", value: 654.2, unit: "ming gektar", label: "Suvni tejash texnologiyalari va tadbirlari o‘tkazilgan maydon", period: "2026-yil yanvar–sentabr", scope: "Qisman davr" },
  },
];

export const annualResult = {
  source: report2025,
  region: uzbekistan,
  metric: { id: "annual-saving", value: 10, unit: "mlrd m³", label: "Vazirlik hisobiga ko‘ra tejalgan suv", period: "2025-yil yakuni", scope: "Yillik natija" },
} satisfies { source: Source; region: string; metric: NonNullable<Reform["metric"]> };
