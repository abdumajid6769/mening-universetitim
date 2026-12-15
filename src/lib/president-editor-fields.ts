export function canonicalEditorUrl(input: string): string | null {
  const value = input.trim();
  if (!/^https:\/\//i.test(value) || value.length > 1000 || /[\p{White_Space}\p{Cc}\\]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url.href;
  } catch { return null; }
}

export const metricUnits = ["gektar", "ming gektar", "mln gektar", "m³", "ming m³", "mln m³", "mlrd m³", "m", "km", "%", "ta", "mlrd so‘m","mln AQSh dollari"] as const;
export const metricScopes = ["Yillik natija", "Yillik reja", "Jami qamrov", "Qisman davr", "Ko‘p yillik reja"] as const;
export const scopesForKind = (kind: string) => kind === "target" ? ["Yillik reja", "Ko‘p yillik reja"] : ["Yillik natija", "Jami qamrov", "Qisman davr"];

export function metricNumber(value: string) {
  if (!/^\d{1,15}(?:[.,]\d{1,8})?$/.test(value)) return null;
  return Number(value.replace(",", "."));
}

export function metricUnitGroup(unit: string) {
  if (unit.endsWith("gektar")) return "area";
  if (unit.endsWith("m³")) return "volume";
  if (unit === "m" || unit === "km") return "length";
  return unit;
}

export function metricValueError(value: string, unit: string, share: string) {
  const amount = metricNumber(value);
  if (value && amount === null) return "Qiymatni musbat yoki nol o‘nlik son shaklida kiriting.";
  if (amount !== null && unit === "ta" && !Number.isInteger(amount)) return "«ta» birligida butun son kiriting.";
  if (amount !== null && unit === "%" && amount > 100) return "Foiz 0 dan 100 gacha bo‘lishi kerak.";
  if (share) {
    const percent = metricNumber(share);
    if (percent === null || percent > 100) return "Ulush 0 dan 100 gacha bo‘lishi kerak.";
  }
  return null;
}
