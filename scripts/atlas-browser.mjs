import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { randomBytes, scryptSync } from "node:crypto";
import { DatabaseSync, backup } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync, unlinkSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3497",
  api = base + "/api/president-water/editor",
  page = base + "/uz/water-reforms/editor";
const password = randomBytes(18).toString("hex"),
  salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64, {
  N: 32768,
  r: 8,
  p: 3,
  maxmem: 67108864,
}).toString("hex");
const sourcePath = process.env.PRESIDENT_DB_PATH;
assert(sourcePath && isAbsolute(sourcePath) && existsSync(sourcePath), "Provide an absolute PRESIDENT_DB_PATH");
mkdirSync(".data", {recursive:true});
const path = resolve(".data", "atlas-browser-" + Date.now() + ".sqlite");
const source = new DatabaseSync(sourcePath, { readOnly: true });
try {
  await backup(source, path);
} finally {
  source.close();
}
const testDb = new DatabaseSync(path);
const expectedIds = testDb.prepare(
  "SELECT id FROM president_metrics WHERE archived=0 UNION ALL SELECT id FROM president_atlas WHERE live IS NOT NULL AND state!='archived' ORDER BY id",
).all().map(r => r.id);
testDb.exec(
  "DELETE FROM president_editor_sessions; DELETE FROM president_editor_attempts",
);
testDb.close();
mkdirSync(".data/audit-7", { recursive: true });
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3497"],
  {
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
  },
);
let browser, p;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  p = await browser.newPage({
    hasTouch: true,
    viewport: { width: 1440, height: 1000 },
  });
  p.setDefaultTimeout(5000);
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => console.error(e.message));
  p.on("response", async (r) => {
    if (r.url().startsWith(api) && !r.ok())
      console.log(r.status(), await r.text().catch(() => ""));
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const shot = async (name) => {
    await p.waitForTimeout(200);
    await p.screenshot({ path: ".data/audit-7/" + name + ".png" });
  };
  const action = async (name) => {
    const [res] = await Promise.all([
      p.waitForResponse(
        (r) => r.url().startsWith(api) && r.request().method() === "POST",
      ),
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

  console.log(path);
  const areas = JSON.parse(
    readFileSync("public/maps/uzbekistan/adm1-v1/regions.json"),
  );
  const pub = base + "/api/president-water/atlas";
  const get = async (q = "") => (await fetch(pub + q)).json();
  assert.equal((await fetch(api + "?lookup=atlas")).status, 401);
  const initial = await get();
  console.log(
    initial.events.length,
    initial.entries.length,
    initial.events.filter((r) => r.areas.length).map((r) => r.id),
  );
  assert.deepEqual(initial.entries.map(row => row.id).sort(), expectedIds);
  await click("Xarita ma’lumotlari");
  const panel = p.locator("[data-atlas-editor]");
  const planValue = area => String(initial.entries.find(row =>
    row.event === "pq-250" && row.area === area && row.year === "2025" && row.layer === "irrigation"
  ).value);
  const draft = {
    area: "samarqand",
    event: "pq-250",
    layer: "irrigation",
    stage: "plan",
    date: new Date().toISOString().slice(0, 10),
    year: "2025",
    mode: "target",
    value: planValue("samarqand"),
    unit: "km",
    uz: "Kanal qurish va rekonstruksiya qilish",
    ru: "Строительство и реконструкция каналов",
    en: "Canal construction and reconstruction",
    method_uz: "PQ-250, 2-ilova",
    method_ru: "ПП-250, приложение 2",
    method_en: "PQ-250, Annex 2",
  };
  for (const [k, v] of Object.entries(draft)) {
    const input = panel.locator('[name="' + k + '"]');
    if ((await input.evaluate((e) => e.tagName)) === "SELECT")
      await input.selectOption(v);
    else await input.fill(v);
  }
  await panel.scrollIntoViewIfNeeded();
  await shot("editor");
  await action("Qoralamani saqlash");
  assert.deepEqual(await get(), initial);
  assert(
    !(await (await fetch(pub + "?format=csv")).text()).includes(
      draft.method_uz,
    ),
  );
  await action("Manbani tekshirdim");
  assert.deepEqual(await get(), initial);
  await action("Nashr qilish");
  const records = async () =>
    (await (await p.request.get(api + "?lookup=atlas")).json()).rows;
  const first = (await records())[0];
  async function post(data) {
    const r = await p.request.post(api, {
      data: { action: "atlas", ...data },
      headers: { Origin: base },
    });
    assert.equal(r.status(), 200, await r.text());
    return await r.json();
  }
  let second = await post({
    operation: "save",
    id: "",
    revision: 0,
    data: {
      ...first.data,
      area: "andijon",
      value: planValue("andijon"),
    },
  });
  for (const operation of ["verify", "publish"])
    second = await post({ ...second, operation });
  await p.goto(base + "/uz/regions?layer=irrigation&year=2025");
  await p.locator(".geo path").first().waitFor();
  const metric = (await get("?layer=irrigation")).entries.find(row => row.id === first.id).series;
  for (const [k, v] of Object.entries({
    metric,
    stage: "plan",
    mode: "target",
    kind: initial.events.find((e) => e.id === "pq-250").kind,
    topic: initial.events.find((e) => e.id === "pq-250").topics[0],
  })) {
    await p.selectOption('[name="' + k + '"]', v);
    await p.waitForFunction(
      ([k, v]) => new URL(location.href).searchParams.get(k) === v,
      [k, v],
    );
  }
  await p.reload();
  await p.locator(".geo path").first().waitFor();
  assert.equal(await p.locator(".cards").first().locator("article").count(), 2);
  await p.locator(".download").waitFor();
  assert.equal(
    (
      await (
        await fetch(await p.locator(".download").evaluate((a) => a.href))
      ).text()
    )
      .trim()
      .split("\r\n").length,
    3,
  );

  for (const i of [0, 6, 9]) {
    await p.locator(".choices input").nth(i).click();
    await p.waitForFunction(
      (i) => document.querySelectorAll(".choices input")[i].checked,
      i,
    );
  }
  assert.equal(await p.locator(".choices input:disabled").count(), 11);
  await p.locator(".bar").first().waitFor();
  assert.equal(await p.locator("table").first().locator(".bar").count(), 2);
  assert.equal((await get("?layer=irrigation&metric=" + metric)).entries.length, 2);
  assert.equal(await p.locator("table").first().locator("tbody tr").count(), 3);
  for (const r of [first, second])
    await post({ id: r.id, revision: r.revision, operation: "archive" });
  assert.deepEqual(await get(), initial);
  console.log("CMS draft review publish compare archive OK");
  await p.goto(base + "/uz/regions");
  const paths = p.locator(".geo path");
  await paths.first().waitFor();
  assert.equal(await paths.count(), 14);
  for (const r of areas) {
    const region = p.getByRole("button", { name: r.names.uz, exact: true });
    await region.press("Enter");
    await p.waitForSelector(
      '.geo path[aria-pressed=true][aria-label="' + r.names.uz + '"]',
    );
    assert.equal(new URL(p.url()).searchParams.get("region"), r.id);
  }
  await p
    .locator(".viewport")
    .evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
  for (const r of areas) {
    const path = p.getByRole("button", { name: r.names.uz, exact: true });
    const point = await path.evaluate((el) => {
      const b = el.getBoundingClientRect();
      for (const f of [0.5, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9])
        for (const g of [0.5, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) {
          const x = Math.round(b.left + b.width * f),
            y = Math.round(b.top + b.height * g);
          if (document.elementFromPoint(x, y) === el) return { x, y };
        }
    });
    assert(point, r.id);
    await p.mouse.move(point.x, point.y);
    await p.waitForFunction(
      (n) => document.querySelector(".tools strong").textContent === n,
      r.names.uz,
    );
    await p.mouse.click(point.x, point.y);
    await p.waitForFunction(
      (id) => new URL(location.href).searchParams.get("region") === id,
      r.id,
    );
  }
  await p.mouse.move(0, 0);
  await click("Kattalashtirish");
  await click("Kichraytirish");
  await click("Xaritani tiklash");
  await p.locator(".geo").scrollIntoViewIfNeeded();
  await shot("map");
  for (const layer of [
    "saving",
    "lining",
    "irrigation",
    "pumps",
    "investment",
    "projects",
    "count",
  ])
    await p.selectOption("[name=layer]", layer);
  await p.selectOption("[name=region]", "toshkent-shahri");
  await p.selectOption("[name=year]", "2025");
  await p.reload();
  assert.equal(await p.inputValue("[name=year]"), "2025");
  assert((await p.innerText(".atlas aside")).includes("Ma’lumot mavjud emas"));
  for (const lang of ["uz", "ru", "en"]) {
    for (const r of areas) {
      const res = await p.goto(
        base +
          "/" +
          lang +
          "/regions/" +
          (r.id === "samarqand" ? "samarkand" : r.id),
        {
          waitUntil: "domcontentloaded",
        },
      );
      assert.equal(res.status(), 200);
      assert.equal(await p.innerText(".atlas h1"), r.names[lang]);
    }
    console.log(lang, 14);
  }
  for (const [w, h, route] of [
    [1440, 1024, "en/analytics"],
    [820, 1050, "ru/regions"],
    [375, 812, "uz/regions"],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.goto(base + "/" + route);
    const chart = p.locator(w === 1440 ? ".atlas section svg" : ".geo svg");
    await chart.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await p.waitForTimeout(500);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await shot("screen-" + w);
    if (w === 1440) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        p.locator(".download").click(),
      ]);
      assert.equal(
        readFileSync(await file.path(), "utf8")
          .trim()
          .split("\r\n").length,
        initial.entries.filter(r => r.value !== null).length + 1,
      );
    } else {
      await paths.first().tap();
      await p.waitForURL(/region=andijon/);
    }
  }
  console.log("14 paths, 42 pages, CSV and responsive OK");
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null) {
    const done = once(server, "exit");
    server.kill();
    await done;
  }
  for (const file of [path, path + "-shm", path + "-wal"]) if (existsSync(file)) unlinkSync(file);
}
