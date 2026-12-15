import { accessPresidentDatabase } from "./president-water-db";
import { configuration, domainAllowed, logChange, usage, type Fields } from "./cms";
import { EditorError, editorRecords } from "./president-water-editor";
import { translationList } from "./water-translations";
import { editorEntities, type EditorEntity } from "@/types/president-editor";

export function dashboard(history = false) {
  const records = Object.keys(editorEntities).flatMap((k) =>
    editorRecords(k as EditorEntity, { query: "", state: "", year: "" }).map((r) => ({ ...r, entity: k })),
  );
  return accessPresidentDatabase((db) => {
    const profile = configuration(db, "profile"),
      settings = configuration(db, "settings");
    const translations = ["ru", "en"].flatMap((l) => translationList(db, l).map((t) => t.state));
    const links = db
      .prepare(
        "SELECT reform_id AS parent,'metric' AS kind,id AS key FROM president_metrics WHERE reform_id IS NOT NULL AND archived=0 UNION ALL SELECT reform_id,'document',reform_id FROM president_documents WHERE archived=0",
      )
      .all();
    const recent = db
      .prepare("SELECT entity,record_key,changed_at FROM president_editor_drafts ORDER BY changed_at DESC LIMIT 6")
      .all();
    return {
      links,
      recent,
      records: [
        ...records,
        { entity: "profile", key: "1", title: profile.data.fullName, live: true, state: profile.state },
      ],
      translations,
      history: db.prepare("SELECT * FROM president_history ORDER BY id DESC LIMIT ?").all(history ? -1 : 6),
      media: db
        .prepare("SELECT id,mime,metadata,revision FROM president_media ORDER BY rowid DESC")
        .all()
        .map((r) => ({
          id: String(r.id),
          mime: String(r.mime),
          revision: Number(r.revision),
          data: JSON.parse(String(r.metadata)),
          used: usage(db, String(r.id)),
          drafts: db
            .prepare("SELECT record_key FROM president_editor_drafts WHERE state!='published' AND instr(content,?)>0")
            .all(r.id)
            .map((x) => x.record_key)
            .concat(settings.state !== "published" && settings.data.portrait === r.id ? ["profile"] : []),
        })),
      profile,
      settings,
      supplement: configuration(db, "supplement"),
    };
  });
}
function check(test: unknown, message = "Maydonlarni tekshiring."): asserts test {
  if (!test) throw new EditorError(message);
}
function date(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s) &&
    s <= new Date().toISOString().slice(0, 10)
  );
}
export function changeConfig(input: Record<string, unknown>, actor: string) {
  return accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    const name = String(input.name),
      op = String(input.operation);
    check(["settings", "profile", "supplement"].includes(name));
    const old = configuration(db, name);
    if (input.revision !== old.revision) throw new EditorError("Yozuv yangilangan. Sahifani yangilang.", 409);
    const data = { ...old.data };
    if (op === "save") {
      if (name === "profile" && input.event) {
        const event = input.event as Fields;
        const day = event.date;
        const history = JSON.parse(
          String(db.prepare("SELECT biography FROM president_profile").get()?.biography),
        ).presidency;
        check(
          date(day) &&
            day >= "2016-01-01" &&
            !history.some((r: Fields) => r.date === day) &&
            !data["event." + day + ".uz"],
          "Sana noto‘g‘ri yoki mavjud.",
        );
        check(typeof event.url === "string" && domainAllowed(db, event.url));
        for (const l of ["uz", "ru", "en"])
          check(typeof event[l] === "string" && event[l].trim() && event[l].length <= 1500);
      }
      for (const k of Object.keys(data)) {
        const v =
          (input.data as Fields)?.[k] ??
          (name === "profile" && k.startsWith("archive.")
            ? "1"
            : name === "profile" && /^(event|url)\./.test(k)
              ? data[k]
              : undefined);
        check(typeof v === "string" && v.length <= 4000);
        data[k] = v.trim();
      }
      if (name === "profile" && input.event) {
        const event = input.event as Fields;
        for (const l of ["uz", "ru", "en"]) data["event." + event.date + "." + l] = event[l].trim();
        data["url." + event.date] = event.url;
        data["archive." + event.date] = "";
      }
    } else {
      check((op === "verify" && old.state === "draft") || (op === "publish" && old.state === "reviewed"));
      if (name === "settings") {
        check(
          date(data.through) && date(data.checked) && data.through <= data.checked && data.through >= old.live.through,
          "Qamrovni qisqartirmang. Tekshirish sanasi bugundan kech bo‘lmasin.",
        );
        check(
          data.domains.split(",").every((d) => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)),
          "Domenlarni vergul bilan bo‘shliqsiz kiriting.",
        );
        if (data.portrait)
          check(db.prepare("SELECT 1 FROM president_media WHERE id=? AND mime='image/webp'").get(data.portrait));
        for (const [key, table] of [
          ["featured", "reforms"],
          ["metrics", "metrics"],
        ]) {
          const ids = data[key].split(",").filter(Boolean);
          check(
            ids.length <= 3 &&
              new Set(ids).size === ids.length &&
              ids.every((id) =>
                db
                  .prepare(
                    "SELECT 1 FROM president_" +
                      table +
                      " WHERE archived=0 AND id=?" +
                      (key === "metrics" ? " AND kind='result'" : ""),
                  )
                  .get(id),
              ),
            "Uchtagacha nashrdagi yozuvni tanlang.",
          );
        }
      } else if (name === "profile") {
        check(date(data.birthDate));
        for (const [k, v] of Object.entries(data)) if (k.startsWith("url.")) check(domainAllowed(db, v));
      } else {
        check(
          /^VMQ-\d+$/.test(data.number) &&
            date(data.date) &&
            date(data.edition) &&
            data.date <= data.edition &&
            domainAllowed(db, data.url) &&
            db.prepare("SELECT 1 FROM president_reforms WHERE id=?").get(data.reform),
        );
        check(
          !db
            .prepare("SELECT 1 FROM president_documents WHERE lower(json_extract(content,'$.number'))=lower(?)")
            .get(data.number),
          "Hujjat mavjud.",
        );
      }
      for (const [k, v] of Object.entries(data))
        if (!k.startsWith("archive") && !["portrait", "metrics", "featured", "water"].includes(k))
          check(v, k + " maydonini to‘ldiring.");
    }
    const state = op === "save" ? "draft" : op === "verify" ? "reviewed" : "published";
    const live = state === "published" ? data : old.live;
    if (state === "published" && name === "settings")
      db.prepare("UPDATE president_profile SET coverage=json_set(coverage,'$.through',?,'$.to',?,'$.checked',?)").run(
        data.through,
        Number(data.through.slice(0, 4)),
        data.checked,
      );
    if (state === "published" && name === "profile") {
      const bio = JSON.parse(String(db.prepare("SELECT biography FROM president_profile").get()?.biography));
      for (const [k, v] of Object.entries(data)) {
        const [group, i, field] = k.split(".");
        if (group === "career" || group === "presidency") bio[group][Number(i)][field] = v;
        else if (!i && v) bio[k] = v;
        else if (k === "water") delete bio.water;
      }
      db.prepare("UPDATE president_profile SET biography=?").run(JSON.stringify(bio));
    }
    const previous = old;
    db.prepare("UPDATE president_config SET draft=?,live=?,state=?,revision=revision+1 WHERE name=?").run(
      JSON.stringify(data),
      JSON.stringify(live),
      state,
      name,
    );
    const result = configuration(db, name);
    logChange(db, name, name, actor, op + " · " + String(input.reason || ""), previous, result);
    db.exec("COMMIT");
    return result;
  }, true);
}
