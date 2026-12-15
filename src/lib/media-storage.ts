import type { DatabaseSync } from "node:sqlite";
import type { Fields } from "./cms";

// The SQLite implementation keeps payloads in the same transaction and backup as their metadata.
export interface MediaStorage {
  put(db: DatabaseSync, id: string, file: { mime: string; bytes: Buffer }, metadata: Fields): void;
  get(db: DatabaseSync, id: string): { mime: string; bytes: Uint8Array } | null;
}

export const mediaStorage: MediaStorage = {
  put(db, id, file, metadata) {
    db.prepare("INSERT INTO president_media VALUES(?,?,?,?,1)").run(
      id,
      file.mime,
      file.bytes.toString("base64"),
      JSON.stringify(metadata),
    );
  },
  get(db, id) {
    const file = db.prepare("SELECT mime,payload FROM president_media WHERE id=?").get(id);
    if (!file) return null;
    return { mime: String(file.mime), bytes: new Uint8Array(Buffer.from(String(file.payload), "base64")) };
  },
};
