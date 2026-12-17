CREATE TABLE president_strategies (
 id TEXT PRIMARY KEY,
 draft TEXT NOT NULL CHECK(json_valid(draft) AND json_extract(draft,'$.id')=id),
 live TEXT CHECK(live IS NULL OR (json_valid(live) AND json_extract(live,'$.id')=id)),
 state TEXT NOT NULL CHECK(state IN ('draft','verified','published','archived')),
 revision INTEGER NOT NULL CHECK(revision>0)
) STRICT;
