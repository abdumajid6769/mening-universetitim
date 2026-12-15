CREATE TABLE president_history (
 id INTEGER PRIMARY KEY, entity TEXT NOT NULL, record_key TEXT NOT NULL, actor TEXT NOT NULL,
 created TEXT NOT NULL, reason TEXT NOT NULL, previous TEXT CHECK(json_valid(previous)), next TEXT NOT NULL CHECK(json_valid(next))
) STRICT;
CREATE TABLE president_media (
 id TEXT PRIMARY KEY, mime TEXT NOT NULL CHECK(mime IN ('image/webp','application/pdf')),
 payload TEXT NOT NULL, metadata TEXT NOT NULL CHECK(json_valid(metadata)), revision INTEGER NOT NULL
) STRICT;
CREATE TABLE president_config (
 name TEXT PRIMARY KEY, draft TEXT NOT NULL CHECK(json_valid(draft)), live TEXT NOT NULL CHECK(json_valid(live)),
 state TEXT NOT NULL, revision INTEGER NOT NULL
) STRICT;
