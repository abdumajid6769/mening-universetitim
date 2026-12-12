CREATE TABLE president_translations (
  entity TEXT NOT NULL CHECK(entity IN ('profile','reform','document','metric','source')),
  record_key TEXT NOT NULL,
  locale TEXT NOT NULL CHECK(locale IN ('ru','en')),
  source_hash TEXT NOT NULL,
  content TEXT NOT NULL CHECK(json_valid(content)),
  state TEXT NOT NULL CHECK(state IN ('draft','reviewed','published')),
  revision INTEGER NOT NULL CHECK(revision > 0),
  live_hash TEXT,
  live_content TEXT CHECK(live_content IS NULL OR json_valid(live_content)),
  CHECK ((live_hash IS NULL) = (live_content IS NULL)),
  PRIMARY KEY(entity,record_key,locale)
) STRICT;
