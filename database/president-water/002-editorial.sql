ALTER TABLE president_sources ADD COLUMN type TEXT NOT NULL DEFAULT 'announcement' CHECK(type IN ('law','report','announcement','biography'));
ALTER TABLE president_sources ADD COLUMN checked_at TEXT;
ALTER TABLE president_sources ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
ALTER TABLE president_reforms ADD COLUMN checked_at TEXT;
ALTER TABLE president_reforms ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
ALTER TABLE president_documents ADD COLUMN kind TEXT NOT NULL DEFAULT 'decision' CHECK(kind IN ('decree','decision','law'));
ALTER TABLE president_documents ADD COLUMN legal_status TEXT NOT NULL DEFAULT 'unmarked' CHECK(legal_status IN ('unmarked','active','repealed'));
ALTER TABLE president_documents ADD COLUMN checked_at TEXT;
ALTER TABLE president_documents ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));
ALTER TABLE president_metrics ADD COLUMN checked_at TEXT;
ALTER TABLE president_metrics ADD COLUMN year_from INTEGER;
ALTER TABLE president_metrics ADD COLUMN year_to INTEGER;
ALTER TABLE president_metrics ADD COLUMN methodology TEXT;
ALTER TABLE president_metrics ADD COLUMN series TEXT;
ALTER TABLE president_metrics ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK(archived IN (0,1));

UPDATE president_sources SET checked_at = (SELECT json_extract(coverage,'$.checked') FROM president_profile WHERE id = 1), type = CASE
  WHEN url LIKE 'https://lex.uz/%' THEN 'law'
  WHEN url LIKE '%/biography%' THEN 'biography'
  WHEN url LIKE 'https://gov.uz/%' OR url LIKE 'https://api-portal.gov.uz/%' THEN 'report'
  ELSE 'announcement' END;
UPDATE president_reforms SET checked_at = (SELECT json_extract(coverage,'$.checked') FROM president_profile WHERE id = 1);
UPDATE president_documents SET checked_at = (SELECT json_extract(coverage,'$.checked') FROM president_profile WHERE id = 1),
  kind = CASE WHEN json_extract(content,'$.number') LIKE 'PF-%' THEN 'decree' WHEN json_extract(content,'$.number') LIKE 'PQ-%' THEN 'decision' ELSE 'law' END,
  legal_status = CASE WHEN json_extract(content,'$.status') LIKE '%dan kuchini yo‘qotgan.%' THEN 'repealed' ELSE 'unmarked' END;
UPDATE president_metrics SET checked_at = (SELECT json_extract(coverage,'$.checked') FROM president_profile WHERE id = 1),
  year_from = CASE id WHEN 'annual-saving' THEN 2025 WHEN 'irrigation-target' THEN 2025 ELSE CAST(substr((SELECT date FROM president_reforms WHERE id = reform_id),1,4) AS INTEGER) END,
  year_to = CASE id WHEN 'annual-saving' THEN 2025 WHEN 'irrigation-target' THEN 2028 ELSE CAST(substr((SELECT date FROM president_reforms WHERE id = reform_id),1,4) AS INTEGER) END,
  methodology = CASE id
    WHEN 'annual-saving' THEN 'Vazirlikning yillik hisoboti suv tejashni suv boshqaruvi, texnologiyalar, irrigatsiya va agrotexnik tadbirlar hisobidan baholaydi. Hisobotda hisoblash formulasi keltirilmagan.'
    WHEN 'irrigation-target' THEN 'PQ-250 dasturida yillar kesimida qurish va rekonstruksiya qilishga rejalashtirilgan tarmoqlar uzunligining jami.'
    WHEN 'saving-coverage' THEN 'Prezident saytida taqdimot sanasidagi jami maydon va sug‘oriladigan yerlardagi ulush e’lon qilingan. Hisoblash formulasi keltirilmagan.'
    WHEN 'nine-month-work' THEN 'Vazirlik to‘qqiz oyda suvni tejash texnologiyalari va tadbirlari amalga oshirilgan maydonni bergan. Lazerli tekislash ham hisobga olingan.'
    ELSE NULL END;

CREATE TABLE president_editor_sessions (
  token_hash TEXT PRIMARY KEY,
  credential_version TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE president_editor_attempts (id INTEGER PRIMARY KEY CHECK(id = 1), window_start INTEGER NOT NULL, attempts INTEGER NOT NULL) STRICT;

CREATE TABLE president_editor_drafts (
  entity TEXT NOT NULL CHECK(entity IN ('reform','document','metric','source')),
  record_key TEXT NOT NULL,
  content TEXT NOT NULL CHECK(json_valid(content)),
  state TEXT NOT NULL CHECK(state IN ('draft','reviewed','published','archived')),
  revision INTEGER NOT NULL CHECK(revision > 0),
  changed_at TEXT NOT NULL,
  changed_by TEXT NOT NULL,
  PRIMARY KEY(entity, record_key)
) STRICT;
