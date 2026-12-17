import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright-core";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { DatabaseSync, backup } from "node:sqlite";
import { existsSync, mkdirSync, unlinkSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
const base = "http://127.0.0.1:3495",
  api = base + "/api/president-water/editor",
  page = base + "/uz/water-reforms/editor";
const password = randomBytes(18).toString("hex"),
  salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 67108864 }).toString("hex");
const sourcePath = process.env.PRESIDENT_DB_PATH;
assert(sourcePath && isAbsolute(sourcePath), "PRESIDENT_DB_PATH must be an absolute path");
assert(existsSync(sourcePath), `CMS test database does not exist: ${sourcePath}`);
const path = resolve(".data", "cms-browser-" + Date.now() + ".sqlite");
const source = new DatabaseSync(resolve(sourcePath), { readOnly: true });
try {
  await backup(source, path);
} finally {
  source.close();
}
const migration = spawnSync(process.execPath, ["scripts/init-president-db.mjs"], {
  cwd: process.cwd(),
  env: { ...process.env, PRESIDENT_DB_PATH: path },
  encoding: "utf8",
  windowsHide: true,
});
assert.equal(migration.status, 0, migration.stderr || migration.stdout);
const testDb = new DatabaseSync(path);
const start = Number(testDb.prepare("SELECT coalesce(max(id),0) n FROM president_history").get().n);
testDb.exec("DELETE FROM president_editor_sessions; DELETE FROM president_editor_attempts");
testDb.close();
mkdirSync(".data/audit-6", { recursive: true });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3495"], {
  stdio: "inherit",
  windowsHide: true,
  env: {
    ...process.env,
    __NEXT_PROCESSED_ENV: "true",
    PRESIDENT_DB_PATH: path,
    PRESIDENT_EDITOR_ORIGIN: base,
    PRESIDENT_EDITOR_NAME: "cms-test",
    PRESIDENT_EDITOR_PASSWORD_HASH: "scrypt$" + salt + "$" + hash,
  },
});
let browser, p;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.setDefaultTimeout(5000);
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => console.error(e.message));
  p.on("response", async (r) => {
    if (r.url().startsWith(api) && !r.ok()) console.log(r.status(), await r.text().catch(() => ""));
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click(),
    field = (name) => p.locator("form").getByLabel(name).first();
  const shot = async (name) => {
    await p.waitForTimeout(200);
    await p.screenshot({ path: ".data/audit-6/" + name + ".png" });
  };
  const action = async (name) => {
    const [res] = await Promise.all([
      p.waitForResponse((r) => r.url().startsWith(api) && r.request().method() === "POST"),
      click(name),
    ]);
    assert.equal(res.status(), 200, await res.text());
    await p.waitForTimeout(180);
  };
  await p.waitForTimeout(600);
  assert.equal((await fetch(api + "?lookup=dashboard")).status, 401);
  await p.goto(page);
  await p.fill("[name=username]", "cms-test");
  await p.fill("[name=password]", password);
  await p.locator("form button").click();
  await p.getByText("Jami yozuvlar", { exact: false }).waitFor();
  await shot("panel");
  const monitoringResponse = await p.request.get(api + "?lookup=monitor");
  assert.equal(monitoringResponse.status(), 200);
  const monitoring = await monitoringResponse.json();
  assert.equal(monitoring.paused, true);
  assert(monitoring.sources.length > 0);
  assert(monitoring.sources.every((source) => !source.enabled && !source.auto));
  assert.equal(monitoring.rows.length, 0);
  await click("Avtomatik monitoring");
  await p.locator("[data-monitor]").waitFor();
  await shot("monitor");
  await click("Media kutubxonasi");
  await p.locator("input[type=file]").setInputFiles({
    name: "suv.png",
    mimeType: "image/png",
    buffer: await sharp({ create: { width: 560, height: 210, channels: 3, background: "#157483" } })
      .png()
      .toBuffer(),
  });
  await p.getByLabel("Sarlavha yoki tavsif").fill("Suv · sinov");
  await p.getByLabel("UZ · muqobil").fill("Sinov rang namunasi");
  await action("Faylni saqlash");
  await p.locator("button img").waitFor();
  await shot("media");
  const media = await p.locator("button img").getAttribute("src");
  assert.equal((await fetch(base + media)).status, 404);
  await click("Suv islohotlari");
  const title = "Suv tejash · CMS sinovi",
    key = "cms-test",
    url = base + "/uz/water-reforms/" + key;
  for (const [k, v] of Object.entries({
    "Yozuv identifikatori": key,
    Sarlavha: title,
    "Voqea sanasi": "2026-12-01",
    Hudud: "Sinov",
    "Manba URL": "https://lex.uz/acts/-5017983?ONDATE=26.09.2020+00",
    "Tekshirilgan sana": "2026-12-02",
    "Qisqa izoh": "Sinov matni",
    "Ko‘tarilgan masala": "Suv",
    "Belgilangan chora": "Sinov",
    "Natija haqida": "Natija tasdiqlanmagan",
    "Kelajakdagi reja": "Sinov rejasi",
  }))
    await field(k).fill(v);
  await field("Mazmun turi").selectOption("initiative");
  await field("Muqova").selectOption({ index: 1 });
  await p.locator("form input[type=checkbox]").first().check();
  await action("Qoralamani saqlash");
  assert.equal((await fetch(base + "/api/president-water/reforms/" + key)).status, 404);
  assert.ok(!(await (await fetch(url)).text()).includes(title));
  await p.locator("form summary").first().click();
  for (const [device, width] of [
    ["Kompyuter", 1100],
    ["Planshet", 768],
    ["Mobil", 375],
  ]) {
    await click(device);
    assert.equal(await p.locator("form iframe").evaluate((frame) => frame.contentWindow.innerWidth), width);
  }
  await p.frameLocator("form iframe").getByText(title, { exact: true }).waitFor();
  await p.locator("form iframe").scrollIntoViewIfNeeded();
  await shot("preview");
  await p.locator("form > label input[type=checkbox]").check();
  await action("Tekshiruvni qayd etish");
  await action("Nashr qilish");
  const publicPage = await browser.newPage();
  await publicPage.goto(url);
  await publicPage.getByText(title, { exact: true }).first().waitFor({ timeout: 4000 });
  await publicPage.screenshot({ path: ".data/audit-6/public.png" });
  assert.equal((await fetch(base + media)).status, 200);
  await click("Tarjimalar");
  await click("EN");
  await p.getByText(title, { exact: true }).first().click();
  await p.locator("textarea[lang=en]").first().waitFor();
  for (const [i, t] of (await p.locator("textarea[lang=en]").all()).entries())
    await t.fill(i === 0 ? "Water conservation test" : "Water test");
  await action("Qoralamani saqlash");
  await shot("translation");
  await action("Tekshirish");
  await action("Nashr qilish");
  await click("Suv islohotlari");
  await p.getByText(title, { exact: true }).first().click();
  await p.locator("form input[readonly]").first().waitFor();
  await field("Sarlavha").fill(title + " v2");
  await action("Qoralamani saqlash");
  await click("Versiyalar tarixi");
  await p
    .locator("summary")
    .filter({ hasText: "#" + (start + 8) })
    .first()
    .click();
  await shot("history");
  await btn("Versiyani tiklash").first().click();
  await p
    .getByText(/Tiklash #/)
    .first()
    .waitFor();
  await click("Suv islohotlari");
  await p.getByText(title, { exact: true }).first().click();
  await click("Arxivlash");
  await action("Arxivlashni tasdiqlash");
  assert.equal((await fetch(base + "/api/president-water/reforms/" + key)).status, 404);
  assert.ok(!(await (await fetch(url)).text()).includes(title));
  await click("Arxiv");
  await click(title);
  await action("Arxivdan tiklash");
  assert.equal((await fetch(base + "/api/president-water/reforms/" + key)).status, 404);
  assert.ok(!(await (await fetch(url)).text()).includes(title));
  await p.locator("form > label input[type=checkbox]").check();
  await action("Tekshiruvni qayd etish");
  await action("Nashr qilish");
  await action("Nashrdan olish");
  assert.equal((await fetch(base + "/api/president-water/reforms/" + key)).status, 404);
  const post = async (data, code = 200) => {
    const result = await p.request.post(api + (data.action === "media" ? "?action=media" : ""), {
      headers: { origin: base },
      data,
    });
    assert.equal(result.status(), code, await result.text());
    return result.json();
  };
  const board = async () => (await p.request.get(api + "?lookup=dashboard")).json();
  const current = await board();
  await post({ action: "save", entity: "reform", key, revision: 0, data: {} }, 409);
  assert.equal(
    (await p.request.post(api, { headers: { origin: "https://example.org" }, data: { action: "save" } })).status(),
    403,
  );
  const metadata = { title: "Sinov", author: "", source: "", license: "", uz: "", ru: "", en: "" };
  const upload = async (bytes, status) =>
    post({ action: "media", data: metadata, payload: bytes.toString("base64") }, status);
  await upload(Buffer.from("invalid image"), 400);
  await upload(Buffer.alloc(5242881), 400);
  for (const format of ["jpeg", "webp"])
    await upload(
      await sharp({
        create: { width: 80, height: 40, channels: 3, background: format === "jpeg" ? "#143552" : "#177664" },
      })
        [format]()
        .toBuffer(),
      200,
    );
  const pdf = await PDFDocument.create();
  pdf.addPage();
  await upload(Buffer.from(await pdf.save()), 200);
  pdf.addJavaScript("test", "");
  await upload(Buffer.from(await pdf.save()), 400);
  const change = async (name, data) => {
    let revision = (await board())[name].revision;
    for (const operation of ["save", "verify", "publish"])
      await post({ action: "config", operation, name, data, revision: revision++ });
  };
  const settings = {
    ...current.settings.data,
    through: "2026-12-10",
    checked: "2026-12-10",
    "headline.uz": "Suv sinovi CMS",
  };
  await change("settings", settings);
  assert.ok((await (await fetch(base + "/uz")).text()).includes(settings["headline.uz"]));
  const profile = async (lang) =>
    (await (await fetch(base + "/api/president-water/profile?locale=" + lang)).json()).biography;
  for (const l of ["uz", "ru", "en"]) assert.equal((await profile(l)).presidency.length, 7);
  const bio = { ...current.profile.data };
  for (const k of Object.keys(bio)) if (k.startsWith("archive.20")) bio[k] = "1";
  await change("profile", bio);
  for (const l of ["uz", "ru", "en"]) assert.equal((await profile(l)).presidency.length, 0);
  await change("profile", current.profile.data);
  assert.equal((await profile("uz")).presidency.length, 7);
  await change("supplement", { ...current.supplement.data, archived: "1" });
  assert.ok(!(await (await fetch(base + "/api/president-water/documents?kind=government")).text()).includes("VMQ-95"));
  await click("Sayt sozlamalari");
  await p.getByLabel("Qamrov oxiri").waitFor();
  await shot("settings");
  await click("Prezident tarjimayi holi");
  await p.getByLabel("Suv xo‘jaligidagi faoliyati").waitFor();
  await shot("profile");
  await p.getByText("Tarixiy band qo‘shish", { exact: true }).click();
  const form = p.locator("details[open]").filter({ hasText: "Tarixiy band qo‘shish" });
  for (const [i, v] of ["2024-11-07", "https://president.uz/oz/lists/view/7676", "Sinov", "Тест", "Test"].entries())
    await form.locator("input").nth(i).fill(v);
  await action("Qoralamani saqlash");
  assert.equal((await profile("uz")).presidency.length, 7);
  assert.equal((await board()).profile.data["event.2024-11-07.en"], "Test");
  await click("Kontent sifati");
  await p
    .getByText(/Hududiy rejalar/)
    .first()
    .click();
  await p
    .getByText(/Sirdaryo viloyati/)
    .first()
    .waitFor();
  await shot("quality");
  await p.getByPlaceholder("Qidirish").fill("pq-250");
  await p.locator("summary").filter({ hasText: "reform:pq-250" }).first().click();
  await shot("review");
  await action("Saqlash");
  const qa = await (await p.request.get(api + "?lookup=quality")).json();
  assert.ok(qa.records.find((x) => x.id === "reform:pq-250").revision >= 1);
  await post({ action: "check-link", url: "https://127.0.0.1/" }, 400);
  const check = await post({ action: "check-link", url: "https://president.uz/oz/lists/view/426" });
  console.log("Link:", check.status);
  await post({ action: "check-link", url: "https://president.uz/oz/lists/view/426" }, 429);
  for (const [locale, button] of [
    ["en", "Content quality"],
    ["ru", "Качество материалов"],
  ]) {
    await p.goto(base + "/" + locale + "/water-reforms/editor");
    await btn(button).click();
    await p
      .getByPlaceholder(locale === "en" ? "Search" : "Поиск")
      .first()
      .waitFor();
  }
  await p.goto(page);
  const drafts = (await board()).records.filter((r) => r.state === "draft" && !r.live);
  if (drafts.some((d) => d.key === "pq-107")) {
    assert.equal((await fetch(base + "/api/president-water/reforms/pq-107")).status, 404);
    const matching = await (await p.request.get(api + "?entity=reform&q=Ayqiron&state=draft&year=2025")).json();
    assert.equal(matching[0].key, "ayqiron-nasos-2025");
    for (const lang of ["ru", "en"]) {
      const ts = await (await p.request.get(api + "?lookup=translations&locale=" + lang)).json();
      const tr = ts.find((r) => r.key === "pq-107" && r.entity === "reform");
      assert.equal(tr.state, "draft");
      await post({ ...tr, action: "translation", operation: "verify", locale: lang }, 409);
    }
    const fixture = JSON.parse((await import("node:fs")).readFileSync("database/audit-6.json", "utf8"));
    for (const d of fixture.rows) {
      const r = drafts.find((r) => r.entity === d.entity && r.key === d.key);
      assert(r, d.key);
      const verified = await post({ ...r, action: "verify" });
      if (["source", "reform"].includes(d.entity)) await post({ ...r, revision: verified.revision, action: "publish" });
    }
    assert.equal(
      (await (await p.request.get(api + "?lookup=translations&locale=en")).json()).find(
        (x) => x.key === "pq-107" && x.entity === "reform",
      ).state,
      "stale",
    );
    console.log("Validated in isolated database", fixture.rows.length);
  }
  await action("Chiqish");
  await p.locator("[name=username]").waitFor();
  assert.equal((await p.request.get(api + "?lookup=dashboard")).status(), 401);
  assert.equal((await p.request.post(api, { headers: { origin: base }, data: { action: "save" } })).status(), 401);
  console.log("CMS OK", path);
} catch (e) {
  console.error((await p?.locator("body").innerText())?.slice(-850));
  throw e;
} finally {
  await browser?.close();
  server.kill();
  await new Promise((resolveWait) => setTimeout(resolveWait, 350));
  for (const file of [path, path + "-shm", path + "-wal"]) {
    try { unlinkSync(file); } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
}
