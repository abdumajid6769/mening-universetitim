CREATE INDEX IF NOT EXISTS president_atlas_live_area
 ON president_atlas(json_extract(live,'$.area'), json_extract(live,'$.year'))
 WHERE live IS NOT NULL;
