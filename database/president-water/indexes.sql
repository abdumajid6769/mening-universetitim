CREATE INDEX IF NOT EXISTS president_sources_public_order ON president_sources(archived, published DESC, url);
