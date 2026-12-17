// Both initialization and private restore apply exactly the same schema.
export const migrations = [
  "001-initial",
  "002-editorial",
  "003-editor-integrity",
  "004-reform-sources",
  "005-translations",
  "006-cms",
  "007-quality",
  "008-atlas",
  "009-strategies",
  "010-regional",
  "011-monitor",
  "012-public-seed",
];

export function validVersions(rows) {
  return (
    rows.length <= migrations.length &&
    rows.every(({ version }, i) => version === i + 1)
  );
}
