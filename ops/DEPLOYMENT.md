# Prezident panelini Linux serveriga o‘rnatish

Bu tartib systemd va Caddy mavjud server uchun. Namunadagi `panel.example.org` o‘rniga o‘z domeningizni yozing. Ilova faqat `127.0.0.1:3847` da tinglaydi. Tashqi trafikni Caddy qabul qiladi. Buyruqlarni server administratori ishga tushiradi.

## 1. Relizni alohida tayyorlash

`/usr/bin/node` versiyasi kamida 24.12.0 bo‘lishi kerak. `node`, `npm`, `git`, `sqlite3` va `openssl` mavjudligini tekshiring. Yangi reliz papkasida oddiy foydalanuvchi sifatida bajaring. Xatolik bo‘lsa relizni faollashtirmang.

```bash
git clone --single-branch --branch president-production --no-tags https://github.com/abdumajid6769/mening-universetitim.git president-panel
cd president-panel
git rev-parse HEAD
/usr/bin/node --version
export NEXT_PUBLIC_SITE_URL=https://panel.example.org
export NEXT_TELEMETRY_DISABLED=1
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

`HEAD` tasdiqlangan commitga mos kelishi kerak. Build paytida berilgan domen serverdagi `NEXT_PUBLIC_SITE_URL` bilan bir xil bo‘lsin. Quyidagi amallar birinchi o‘rnatish uchun. Yangilashda alohida reliz papkasi va oldindan tekshirilgan snapshot ishlating.

```bash
id president-panel || sudo useradd --system --user-group --home-dir /var/lib/president-panel --shell /usr/sbin/nologin president-panel
sudo install -d -m 0755 /srv/president-panel/releases
sudo install -d -o president-panel -g president-panel -m 0700 /var/lib/president-panel /var/backups/president-panel
sudo install -d -o root -g root -m 0700 /etc/president-panel
release="/srv/president-panel/releases/$(git rev-parse HEAD)"
sudo mkdir "$release"
sudo cp -a .next node_modules public src database scripts ops package.json package-lock.json next.config.ts tsconfig.json "$release/"
sudo chown -R root:root "$release"
sudo chmod -R a+rX "$release"
sudo install -d -o president-panel -g president-panel -m 0700 "$release/.next/cache"
sudo chown -R president-panel:president-panel "$release/.next/cache"
sudo ln -sT "$release" /srv/president-panel/current
cd /srv/president-panel/current
```

## 2. Sozlamalar va SQLite

Birinchi o‘rnatishda `ops/panel.env.example` namunasini `/etc/president-panel/panel.env` ga root egasi va 0600 rejimi bilan o‘rnating. Mavjud sozlamani saqlang. `sudoedit` orqali to‘ldiring.

| Nomi | Qiymat |
|---|---|
| NEXT_PUBLIC_SITE_URL | Build uchun tanlangan HTTPS manzil |
| PRESIDENT_EDITOR_ORIGIN | Xuddi shu origin, oxirida slash bo‘lmasin |
| PRESIDENT_DB_PATH | /var/lib/president-panel/panel.sqlite |
| PRESIDENT_EDITOR_NAME | Muharrir logini |
| PRESIDENT_EDITOR_PASSWORD_HASH | `node scripts/hash-president-password.mjs` standart kirishdan o‘qib yaratgan scrypt xeshi |
| NEXT_TELEMETRY_DISABLED | 1 |
| NODE_ENV | Xizmat fayli production qiymatini beradi |

Parolni buyruq argumentiga yoki Git fayliga yozmang. Xeshdagi dollar belgilarini saqlang. Environment faylini shell orqali ishga tushirmang.

SQLite va media bir bazada saqlanadi. Yangi o‘rnatishda ommaviy kontent uchun quyidagi buyruq yetadi. Ichki tarix ham kerak bo‘lsa, avval keyingi bo‘limdagi shifrlangan nusxani tiklang.

```bash
sudo -u president-panel env PRESIDENT_DB_PATH=/var/lib/president-panel/panel.sqlite /usr/bin/node scripts/init-president-db.mjs
sudo -u president-panel sqlite3 -readonly /var/lib/president-panel/panel.sqlite 'PRAGMA integrity_check; PRAGMA foreign_key_check; SELECT count(*) FROM president_migrations;'
```

Kutilgan natija `ok`, tashqi kalit xatosi yo‘q va 12 ta migratsiya. Yangi bazada 30 ta islohot, 21 ta hujjat, 35 ta manba, 7 ta ko‘rsatkich, 3 ta qo‘shimcha aloqa, 188 ta tarjima, 374 ta hududiy yozuv va 7 ta strategiya bo‘ladi.

## 3. Maxfiy nusxani ko‘chirish va tiklash

`ops/snapshot.mjs` SQLite backup API va AES-256-GCM ishlatadi. U tarjimalar, media, muharrir tarixi va qoralamalarni saqlaydi. Sessiyalar va kirish urinishlari tiklanmaydi. Boshqa formatdagi eski DPAPI nusxasini avval tegishli Windows hisobida ochib, himoyalangan nusxadan yangi `PANEL01` snapshot yarating.

1. Manba kompyuterda Git tashqarisidagi cheklangan papkada 32 tasodifiy **binar bayt**li kalit yarating. `PANEL_KEY_FILE` ga shu fayl yo‘lini, `PANEL_BACKUPS` ga alohida yopiq papka yo‘lini va `PRESIDENT_DB_PATH` ga tekshirilgan SQLite nusxasining mutlaq yo‘lini bering. `node ops/snapshot.mjs save` ni bajaring. Ishlayotgan SQLite faylini oddiy nusxalash WAL ma’lumotlarini qoldirishi mumkin.
2. SSH host kalitini tekshiring. Faqat shifrlangan `.gcm` faylini SFTP yoki SCP bilan serverdagi administratorga tegishli 0700 papkaga uzating. Ikkala tomonda SHA-256 ni solishtiring. Kalitni alohida maxfiy ma’lumotlar ombori orqali yetkazing. Tiklash uchun aynan o‘sha kalit kerak.
3. Serverda kalitni `/etc/president-panel/snapshot.key` ga root egasi va 0600 bilan joylang. Git, chat yoki logga kalit yubormang. Zaxira kalitini alohida himoyalangan joyda saqlang. Yangi tizimda import bo‘lmasa avval fayl yo‘qligini tekshiring va `sudo sh -c 'umask 077 && set -C && openssl rand 32 > /etc/president-panel/snapshot.key'` bilan bir marta yarating.
4. Xizmat va uchta timer ishlayotgan bo‘lsa ularni to‘xtating, faol worker hamda backup tugaganini tekshiring. Mavjud bazaning yangi shifrlangan nusxasini oldindan oling. Quyidagi misolda `/root/incoming/panel.gcm` o‘rniga kelgan faylni ko‘rsating. Faqat bo‘sh manzilga tiklang.

```bash
cd /srv/president-panel/current
sudo env PANEL_KEY_FILE=/etc/president-panel/snapshot.key /usr/bin/node ops/snapshot.mjs restore /root/incoming/panel.gcm /var/lib/president-panel/restored.sqlite
sudo chown president-panel:president-panel /var/lib/president-panel/restored.sqlite
sudo -u president-panel env PRESIDENT_DB_PATH=/var/lib/president-panel/restored.sqlite /usr/bin/node scripts/init-president-db.mjs
sudo -u president-panel sqlite3 -readonly /var/lib/president-panel/restored.sqlite 'PRAGMA integrity_check; PRAGMA foreign_key_check; SELECT count(*) FROM president_reforms WHERE archived=0; SELECT count(*) FROM president_history;'
```

Tiklangan yozuvlarni manba bilan solishtiring. Birinchi o‘rnatishda `panel.sqlite` va shu nomdagi WAL, SHM, journal yo‘qligini tekshirib `sudo mv -n /var/lib/president-panel/restored.sqlite /var/lib/president-panel/panel.sqlite` qiling. Mavjud tizimda almashtirishdan oldin eski bazani yordamchi fayllari bilan birga alohida himoyalangan papkada saqlang. Asosiy yo‘l barcha xizmatlar uchun bir xil qoladi. Tiklanganda monitoring sozlamalari ham qaytadi. Timerni yoqishdan oldin CMS orqali avtomatik nashr o‘chirilganini tekshiring.

## 4. Xizmatlar, HTTPS va kuzatuv

```bash
cd /srv/president-panel/current
sudo install -m 0644 ops/president-panel*.service ops/president-panel*.timer /etc/systemd/system/
sudo systemd-analyze verify /etc/systemd/system/president-panel*.service /etc/systemd/system/president-panel*.timer
sudo systemctl daemon-reload
sudo systemctl enable --now president-panel.service
curl -fsS http://127.0.0.1:3847/api/health
```

DNS yozuvini serverga yo‘naltiring va tashqi 80/443 portlarini tekshiring. `ops/Caddyfile` dagi domenni moslab, blokni Caddy’ning amaldagi konfiguratsiyasiga alohida sayt sifatida qo‘shing. Boshqa saytlar konfiguratsiyasini saqlang. So‘ng `sudo caddy validate --config /etc/caddy/Caddyfile` muvaffaqiyatli tugasa `sudo systemctl reload caddy` qiling. `curl -fsS https://panel.example.org/api/health` HTTP 200 va `{"ok":true}` qaytarishi kerak.

| systemd xizmati | Vazifasi va server mahalliy vaqti |
|---|---|
| president-panel | Next.js, avariyadan so‘ng 8 soniyada qayta ishga tushadi |
| president-panel-monitor | 06:00 va 18:00, 0–300 soniya kechikish. Faqat yoqilgan manbalarni tekshiradi |
| president-panel-links | 04:30, 0–300 soniya kechikish. Rasmiy havolalarni tekshiradi |
| president-panel-backup | 02:15, `/var/backups/president-panel`. systemd `LoadCredential` orqali kalitni `CREDENTIALS_DIRECTORY` dan beradi |

Toza bazada manbalar va avtomatik nashr o‘chiq, umumiy nashr pauzada. Tasdiqlangan manbalarni CMS ichida yoqing. Worker davri alohida manba uchun berilgan daqiqalardan uzoq bo‘lsa, tekshiruv keyingi timer ishga tushganda bajariladi.

```bash
sudo systemctl start president-panel-backup.service
sudo systemctl enable --now president-panel-backup.timer president-panel-links.timer president-panel-monitor.timer
systemctl list-timers 'president-panel*'
sudo journalctl -u president-panel -u president-panel-monitor -u president-panel-backup -u president-panel-links -n 100
```

## 5. Serverdagi qabul sinovi va rollback

- Rebootdan keyin xizmat, uchta timer, disk huquqlari, TLS va health javobini tekshiring. 3847 faqat loopback manziliga bog‘langan bo‘lsin.
- Uch tilda bosh sahifa, 14 hudud, strategiyalar, CSV, qidiruv, CMS login/logout va anonim kirishda 401 ni tekshiring. Sinov yozuvlarini faqat ajratilgan bazada yarating.
- Worker jurnalida real manba, takroriy material va tarmoq uzilishini tekshiring. Ruxsatsiz nashr bo‘lmasin. Jurnal, bo‘sh disk va backup yoshiga ogohlantirish belgilang.
- Avtomatik backupni boshqa bo‘sh papkaga tiklab, SQLite yaxlitligi, tashqi kalitlar va yozuvlar sonini tekshiring. Shifrlangan nusxani boshqa himoyalangan saqlash joyiga ham ko‘chiring.
- Har yangilashdan oldin oldingi reliz yo‘li, unit fayllari va tekshirilgan snapshotni saqlang. Orqaga qaytishda xizmat va timerlarni to‘xtating, yozuvchi jarayonlar tugashini kuting. `current` havolasini avvalgi relizga qaytaring. Sxema mos bo‘lmasa yangi yozuvlarni saqlab, yangilashdan oldingi backupni 3-bo‘lim tartibida tiklang. Unit fayllari almashsa `daemon-reload` qiling. Xizmatni ishga tushirib, health va kontentni tekshirgach timerlarni qayta yoqing.
