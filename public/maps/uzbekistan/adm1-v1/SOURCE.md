# O‘zbekistonning ADM1 chegaralari — v1

## Manba va aniqlik

- Geometriya Tolegen Akynzhanovning OpenStreetMap asosidagi **UZB_OSM_BORDER_LVL_2** qatlamidan olingan. Nashr sanasi **2025-yil 1-iyun**, commit `14c8adeed436086b5459ed9a0b8327d64229102c`. Manbada OSM eksportining aniq vaqti va geodezik aniqlik sertifikati ko‘rsatilmagan. Qatlam mamlakat miqyosidagi mavzuli xarita uchun tayyorlangan. [Asl GeoJSON](https://github.com/negeloT/uzbekistan_borders/blob/14c8adeed436086b5459ed9a0b8327d64229102c/LVL_2/GEOJSON_LVL_2/UZB_OSM_BORDER_LVL_2.geojson) · [Nashr vaqti](https://github.com/negeloT/uzbekistan_borders/commit/14c8adeed436086b5459ed9a0b8327d64229102c)
- Kadastr agentligining Milliy geoaxborot tizimida ochiq ADM1 eksporti va qayta tarqatish shartlari tasdiqlanmadi. OCHA COD-AB katalogida 14 obyekt va CC BY 3.0 IGO ko‘rsatilgan. Asl eksport faylini tekshirish uchun ochib bo‘lmadi. geoBoundaries UZB ADM1 metama’lumotida 2017-yil chegaralari va ODbL 1.0 ko‘rsatilgan. Ushbu sana Toshkent shahri va Toshkent viloyati chegarasining 2021-yil avgustdagi rasmiy o‘zgarishidan oldin. [Milliy geoaxborot tizimi](https://dgov.uz/uz/solution/detail/52/) · [OCHA COD-AB katalogi](https://orionterrametrics.com/data/uzbekistan/boundaries/uzbekistan-subnational-administrative-boundaries-4649) · [geoBoundaries metama’lumoti](https://www.geoboundaries.org/api/current/gbOpen/UZB/ADM1/) · [Chegara o‘zgarishi](https://lex.uz/ru/acts/5658189)
- Toshkent shahri va Toshkent viloyati ikki alohida obyekt. Shahar geometriyasining manba bo‘yicha taxminiy sferik maydoni **439,5 km²**. 2024-yilda tasdiqlangan bosh rejada **438,73 km²** ko‘rsatilgan. Maydon solishtiruvi taxminan **0,18%** farqni ko‘rsatadi va chegara chizig‘ining nuqtama-nuqta aniqligini o‘lchamaydi. Kadastr aniqligi yoki 2025-yilgi nashrdan keyingi barcha huquqiy tuzatishlar uchun davlat reyestri talab etiladi. [Toshkent shahrining bosh rejasi, 5-band](https://lex.uz/en/acts/-7278242) · [Davlat reyestri tartibi](https://www.lex.uz/mact/-7254182)
- `regions.json` katalogidagi `id` loyiha ichidagi barqaror identifikator. `mhobt` birinchi darajadagi hududning to‘rt xonali statistik kodi. `osmRelationId` manbadagi OpenStreetMap munosabatining identifikatori. Nomlar alohida UZ/RU/EN maydonlarida. [Statistika qo‘mitasining MHOBT qo‘llanmasi](https://stat.uz/images/uploads/docs/rukovodstvo.pdf#page=14) · [SOATO kodlari](https://nrm.uz/contentf?doc=395915_soato_%28sistema_oboznacheniya_administrativno-territorialnyh_obrazovaniy%29&products=1_zakonodatelstvo_ruz) · [SIAT hudud nomlari](https://siat.stat.uz/data/246/)

## Litsenziya va atributsiya

**© OpenStreetMap contributors. OSM asosidagi geometriya — ODbL 1.0.** Geometriyani nusxalash, moslashtirish va qayta tarqatish atributsiya va ODbL talablariga rioya qilinganda mumkin. Ommaviy tarqatiladigan hosila geografik baza ODbL shartlarida taqdim etiladi. Xarita namoyishida OpenStreetMap atributsiyasi va litsenziya havolasi ko‘rsatiladi. Asl eksport muallifi **Tolegen Akynzhanov**. Manba omborida eksport uchun **CC BY 4.0** ko‘rsatilgan. Muallif atributsiyasi saqlangan, OSM geometriyasi uchun ODbL shartlari qo‘llanadi. [OpenStreetMap Copyright](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) · [Manba litsenziyasi](https://github.com/negeloT/uzbekistan_borders/blob/1df25e4df1ef582905bfb3f6e5c56a608953deb3/LICENSE.txt)

## Mahalliy resurslar

| Fayl | Tarkib | Gzip |
|---|---|---:|
| `regions.json` | 14 hududning UZ/RU/EN katalogi | |
| `boundaries.geojson` | WGS84, uzunlik–kenglik, 14 hudud, 22 halqa | 50 201 bayt |
| `boundaries.svg` | 14 ta `path`, har birida katalogdagi `id`, `viewBox="0 0 960 640"` | 48 469 bayt |

Koordinatalar 7 kasr xonasigacha normallashtirildi. Umumiy chegara yoylari tutashuv nuqtalarida ajratilib, har biri bir marta, har ikki hudud uchun bir xil soddalashtirildi. Douglas–Peucker og‘ishi **0,002°**. Kontur nuqtalari **36 662 dan 5 856 gacha** qisqardi. Soddalashtirishdan keyingi eng katta nisbiy tekislik maydoni farqi **0,075% dan kichik**. SVG uchun standart paralleli 41,5° bo‘lgan ekvirektangular proyeksiya ishlatilgan. Fayllar mahalliy va versiyalangan. Ularni ishlatish uchun tashqi API kaliti kerak emas.

## Qayta yaratish va test

Yuqoridagi commitga biriktirilgan asl GeoJSON faylini yuklab oling. SHA-256 `ce10a321778077ba38b70815b231ae63a7a289dddaeb8b858d526e1f007cd014`. Skript fayl xeshini, katalog bilan bog‘lanishni va soddalashtirishdagi maydon farqini tekshiradi.

```sh
node scripts/build-uzbekistan-boundaries.mjs "path/to/upstream.geojson"
node --test scripts/uzbekistan-boundaries.test.mjs
```

Avtomatik tekshiruvlar katalog va geometriya mosligi, identifikatorlar yagonaligi, halqalar, umumiy chegaralar, kesishuvlar, ichki maydonlar, Toshkent shahri va viloyati hamda SVG hajmini qamrab oladi.
