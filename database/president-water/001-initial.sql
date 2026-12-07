CREATE TABLE president_sources (
  url TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  label TEXT NOT NULL,
  published TEXT,
  verification TEXT NOT NULL CHECK (verification = 'verified')
) STRICT;

CREATE TABLE president_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  source_url TEXT NOT NULL REFERENCES president_sources(url),
  biography TEXT NOT NULL CHECK (json_valid(biography)),
  coverage TEXT NOT NULL CHECK (json_valid(coverage))
) STRICT;

CREATE TABLE president_reforms (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  region TEXT NOT NULL,
  source_url TEXT NOT NULL REFERENCES president_sources(url),
  content TEXT NOT NULL CHECK (json_valid(content))
) STRICT;

CREATE INDEX president_reforms_date ON president_reforms(date DESC, id);

CREATE TABLE president_documents (
  reform_id TEXT PRIMARY KEY REFERENCES president_reforms(id),
  content TEXT NOT NULL CHECK (json_valid(content))
) STRICT;

CREATE TABLE president_metrics (
  id TEXT PRIMARY KEY,
  reform_id TEXT UNIQUE REFERENCES president_reforms(id),
  kind TEXT NOT NULL CHECK (kind IN ('result', 'target')),
  region TEXT,
  source_url TEXT REFERENCES president_sources(url),
  content TEXT NOT NULL CHECK (json_valid(content)),
  CHECK (reform_id IS NOT NULL OR (source_url IS NOT NULL AND region IS NOT NULL))
) STRICT;
