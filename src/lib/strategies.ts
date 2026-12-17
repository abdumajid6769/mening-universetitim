import { accessPresidentDatabase } from "./president-water-db";
import { EditorError } from "./president-water-editor";
import { logChange } from "./cms";
import { regions } from "./atlas-model";
import { validStrategy, type Strategy } from "./strategy-model";

export function strategies() {
  return accessPresidentDatabase((db) =>
    db
      .prepare(
        "SELECT live FROM president_strategies WHERE live IS NOT NULL AND state!='archived' ORDER BY json_extract(live,'$.date'),id",
      )
      .all()
      .map((r) => JSON.parse(String(r.live)) as Strategy),
  );
}
export function strategyBoard() {
  return accessPresidentDatabase((db) => ({
    rows: db
      .prepare(
        "SELECT id,draft,state,revision FROM president_strategies ORDER BY id",
      )
      .all()
      .map((r) => ({
        id: String(r.id),
        data: JSON.parse(String(r.draft)) as Strategy,
        state: String(r.state),
        revision: Number(r.revision),
      })),
    versions: db
      .prepare(
        "SELECT id,record_key,created,reason FROM president_history WHERE entity='strategy' AND previous IS NOT NULL AND previous!='null' ORDER BY id DESC",
      )
      .all()
      .map((r) => ({
        id: Number(r.id),
        key: String(r.record_key),
        created: String(r.created),
        reason: String(r.reason),
      })),
    reforms: db
      .prepare("SELECT id FROM president_reforms WHERE archived=0")
      .all()
      .map((r) => String(r.id)),
    metrics: db
      .prepare("SELECT id FROM president_metrics WHERE archived=0")
      .all()
      .map((r) => String(r.id)),
  }));
}
export function changeStrategy(input: Record<string, unknown>, actor: string) {
  const { id, operation: op, revision } = input;
  if (
    typeof id !== "string" ||
    typeof op !== "string" ||
    !["save", "verify", "publish", "archive", "restore"].includes(op)
  )
    throw new EditorError("Amal noto‘g‘ri.");
  return accessPresidentDatabase((db) => {
    db.exec("BEGIN IMMEDIATE");
    const row = db
      .prepare("SELECT * FROM president_strategies WHERE id=?")
      .get(id);
    if (
      (row?.revision ?? 0) !== revision ||
      (!row && op !== "save") ||
      (op === "publish" && row?.state !== "verified") ||
      (op === "verify" && row?.state !== "draft")
    )
      throw new EditorError("Versiyani tekshiring.", 409);
    const prev = row
      ? { data: { content: String(row.draft) }, state: row.state, revision }
      : null;
    let data: Strategy;
    try {
      let raw = op === "save" ? input.data : JSON.parse(String(row?.draft));
      if (op === "restore") {
        const h = db
          .prepare(
            "SELECT previous FROM president_history WHERE entity='strategy' AND record_key=? AND id=?",
          )
          .get(id, Number(input.version));
        raw = JSON.parse(JSON.parse(String(h?.previous)).data.content);
      }
      data = raw;
      if (
        (op === "publish" &&
          db
            .prepare(
              "SELECT 1 FROM president_strategies WHERE id<>? AND (upper(json_extract(live,'$.number'))=upper(?) OR json_extract(live,'$.source')=?)",
            )
            .get(id, data.number, data.source)) ||
        data.id !== id ||
        !validStrategy(data, op === "publish" || op === "verify") ||
        (op !== "archive" &&
          data.regions.some((k) => !regions.some((r) => r.id === k))) ||
        (op !== "archive" &&
          data.reforms.some(
            (k) =>
              !db
                .prepare(
                  "SELECT 1 FROM president_reforms WHERE id=? AND archived=0",
                )
                .get(k),
          )) ||
        (op !== "archive" &&
          data.metric &&
          !db
            .prepare(
              "SELECT 1 FROM president_metrics WHERE id=? AND archived=0",
            )
            .get(data.metric))
      )
        throw Error();
    } catch {
      throw new EditorError("Strategiya ma’lumotlarini tekshiring.");
    }
    const state =
      op === "publish"
        ? "published"
        : op === "verify"
          ? "verified"
          : op === "archive"
            ? "archived"
            : "draft";
    const content = JSON.stringify(data);
    const live =
      op === "archive"
        ? null
        : op === "publish"
          ? content
          : (row?.live ?? null);
    const next = Number(revision) + 1;
    db.prepare(
      "INSERT INTO president_strategies VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET draft=excluded.draft,live=excluded.live,state=excluded.state,revision=excluded.revision",
    ).run(id, content, live, state, next);
    logChange(db, "strategy", id, actor, op, prev, {
      data: { content },
      state,
      revision: next,
    });
    db.exec("COMMIT");
    return { id, revision: next, state };
  }, true);
}
