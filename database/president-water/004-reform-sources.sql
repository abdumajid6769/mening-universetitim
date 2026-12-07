CREATE TABLE president_reform_sources (
  reform_id TEXT NOT NULL REFERENCES president_reforms(id),
  source_url TEXT NOT NULL REFERENCES president_sources(url),
  PRIMARY KEY (reform_id, source_url)
) STRICT;

CREATE INDEX president_reform_sources_url ON president_reform_sources(source_url);
