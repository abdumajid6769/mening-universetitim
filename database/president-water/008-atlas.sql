CREATE TABLE president_atlas(
 id TEXT PRIMARY KEY,
 draft TEXT NOT NULL CHECK(json_valid(draft)),
 live TEXT CHECK(live IS NULL OR json_valid(live)),
 state TEXT NOT NULL CHECK(state IN ('draft','reviewed','published','archived')),
 revision INTEGER NOT NULL CHECK(revision>0)
) STRICT;