CREATE TABLE president_watch (
 id TEXT PRIMARY KEY, config TEXT NOT NULL CHECK(json_valid(config))
) STRICT;
CREATE TABLE president_updates (
 id TEXT PRIMARY KEY, source TEXT NOT NULL, url TEXT NOT NULL UNIQUE, number TEXT NOT NULL,
 digest TEXT NOT NULL, state TEXT NOT NULL, revision INTEGER NOT NULL,
 draft TEXT NOT NULL CHECK(json_valid(draft)), live TEXT CHECK(live IS NULL OR json_valid(live))
) STRICT;
CREATE INDEX updates_digest ON president_updates(digest);
CREATE INDEX updates_number ON president_updates(number) WHERE number != '';
CREATE INDEX updates_public ON president_updates(json_extract(live,'$.date') DESC) WHERE live IS NOT NULL;
CREATE TABLE president_watch_log (
 id INTEGER PRIMARY KEY, at TEXT NOT NULL, actor TEXT NOT NULL, source TEXT NOT NULL,
 action TEXT NOT NULL, item TEXT NOT NULL, detail TEXT NOT NULL
) STRICT;
CREATE INDEX watch_history ON president_watch_log(item,id DESC);
