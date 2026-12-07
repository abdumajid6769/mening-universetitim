ALTER TABLE president_metrics ADD COLUMN period_start TEXT;
ALTER TABLE president_metrics ADD COLUMN period_end TEXT;

UPDATE president_metrics
SET period_start = '2025-01-01', period_end = '2025-12-31'
WHERE id = 'annual-saving' AND year_from = 2025 AND year_to = 2025
  AND json_extract(content, '$.scope') = 'Yillik natija';

UPDATE president_metrics
SET period_start = '2026-01-01', period_end = '2026-09-30'
WHERE id = 'nine-month-work' AND year_from = 2026 AND year_to = 2026
  AND json_extract(content, '$.period') = '2026-yil yanvar–sentabr';

CREATE INDEX president_reforms_source ON president_reforms(source_url, archived);
CREATE INDEX president_metrics_source ON president_metrics(source_url, archived);
CREATE INDEX president_documents_url ON president_documents(json_extract(content, '$.currentUrl'), archived);
