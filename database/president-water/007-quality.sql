CREATE TABLE president_quality(
 id TEXT PRIMARY KEY,
 content TEXT NOT NULL CHECK(json_valid(content)),
 revision INTEGER NOT NULL CHECK(revision>0),
 updated TEXT NOT NULL
) STRICT;
CREATE TABLE president_link_checks(
 url TEXT PRIMARY KEY,
 status TEXT NOT NULL CHECK(status IN ('ok','redirect','broken','unknown')),
 checked TEXT NOT NULL
) STRICT;