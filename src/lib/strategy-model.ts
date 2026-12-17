export const languages = ["uz", "ru", "en"] as const;
export type Lang = (typeof languages)[number];
export type Text = Record<Lang, string>;
export const statuses = ["active", "partial", "repealed"] as const;
export type Goal = {
  label: Text;
  unit: string;
  base: number | null;
  target: number | null;
  year: string;
  actual: number | null;
  report: string;
  evidence: string;
  confirmed: boolean;
  comparable: boolean;
};
export type Strategy = {
  id: string;
  number: string;
  date: string;
  period: string;
  revisionDate: string;
  status: (typeof statuses)[number];
  checked: string;
  title: Text;
  summary: Text;
  clause: Text;
  amendment: Text;
  links: string[];
  source: string;
  translation: Text;
  regions: string[];
  reforms: string[];
  metric: string;
  goals: Goal[];
};
export const language = (l: string): Lang =>
  l === "ru" || l === "en" ? l : "uz";
export const blankText = () => ({ uz: "", ru: "", en: "" });
export const newGoal = (): Goal => ({
  label: blankText(),
  unit: "ha",
  base: null,
  target: null,
  year: "",
  actual: null,
  report: "",
  evidence: "",
  confirmed: false,
  comparable: false,
});
export const newStrategy = (): Strategy => ({
  id: "",
  number: "",
  date: "",
  period: "",
  revisionDate: "",
  checked: "",
  source: "",
  title: blankText(),
  summary: blankText(),
  clause: blankText(),
  amendment: blankText(),
  links: [],
  status: "active",
  translation: { uz: "original", ru: "independent", en: "independent" },
  regions: [],
  reforms: [],
  metric: "",
  goals: [newGoal()],
});
export function official(s: string, law = false) {
  try {
    const url = new URL(s);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      (law
        ? /^(www\.)?lex\.uz$/.test(url.hostname) &&
          /\/(docs|acts)\/-?\d+/.test(url.pathname)
        : /^(?:[a-z0-9-]+\.)*(?:lex|president|gov|stat)\.uz$/.test(
            url.hostname,
          ))
    );
  } catch {
    return false;
  }
}
export function result(g: Goal) {
  return g.confirmed &&
    g.report &&
    official(g.evidence) &&
    Number.isFinite(g.actual)
    ? g.actual
    : null;
}
// Progress from baseline to target, including targets that decrease.
export function progress(g: Goal) {
  const a = result(g);
  if (
    a === null ||
    !g.comparable ||
    !g.unit ||
    !/^\d{4}$/.test(g.year) ||
    g.report !== g.year ||
    g.base === null ||
    g.target === null ||
    g.target === g.base
  )
    return null;
  const value = (100 * (a - g.base)) / (g.target - g.base);
  return Number.isFinite(value) ? Number(value.toFixed(1)) : null;
}
export function validStrategy(d: Strategy, review: boolean) {
  const str = (s: string) =>
    typeof s === "string" && s.length <= 800 && (!review || !!s.trim());
  const tri = (t: Text) => languages.every((l) => str(t[l]));
  const date = (s: string) =>
    typeof s === "string" &&
    ((!review && !s) ||
      (/^\d{4}-\d{2}-\d{2}$/.test(s) &&
        Number.isFinite(Date.parse(s)) &&
        new Date(s).toISOString().startsWith(s)));
  const ids = (a: string[]) =>
    Array.isArray(a) &&
    a.length <= 100 &&
    a.every((s) => typeof s === "string" && /^[a-z0-9-]{1,100}$/.test(s));
  return (
    typeof d.id === "string" &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id) &&
    d.id.length <= 80 &&
    str(d.number) &&
    [d.date, d.checked, d.revisionDate].every(date) &&
    str(d.period) &&
    (!review ||
      (/^\d{4}[–-]\d{4}$/.test(d.period) &&
        d.period.slice(0, 4) <= d.period.slice(-4) &&
        d.date <= d.revisionDate &&
        d.date <= d.checked &&
        d.revisionDate <= d.checked &&
        d.checked <= new Date().toISOString().slice(0, 10))) &&
    statuses.includes(d.status) &&
    [d.title, d.summary, d.clause, d.amendment].every(tri) &&
    Array.isArray(d.links) &&
    d.links.length <= 10 &&
    d.links.every(
      (s) =>
        typeof s === "string" &&
        s.length <= 800 &&
        ((!review && !s) || official(s)),
    ) &&
    languages.every((l) =>
      ["original", "independent", "official"].includes(d.translation[l]),
    ) &&
    str(d.source) &&
    (!d.source || official(d.source, true)) &&
    ids(d.regions) &&
    ids(d.reforms) &&
    typeof d.metric === "string" &&
    (!d.metric || ids([d.metric])) &&
    Array.isArray(d.goals) &&
    d.goals.length <= 30 &&
    (!review || d.goals.length > 0) &&
    d.goals.every(
      (g) =>
        tri(g.label) &&
        str(g.unit) &&
        str(g.year) &&
        (!review ||
          (/^\d{4}$/.test(g.year) &&
            g.year >= d.period.slice(0, 4) &&
            g.year <= d.period.slice(-4))) &&
        [g.base, g.target, g.actual].every(
          (v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 1e15),
        ) &&
        typeof g.confirmed === "boolean" &&
        typeof g.comparable === "boolean" &&
        typeof g.report === "string" &&
        typeof g.evidence === "string" &&
        (!g.evidence || official(g.evidence)) &&
        (!review ||
          (g.actual === null
            ? !g.confirmed && !g.comparable
            : result(g) !== null &&
              (/^\d{4}$/.test(g.report)
                ? g.report >= d.period.slice(0, 4) &&
                  g.report <= d.checked.slice(0, 4)
                : date(g.report) &&
                  g.report >= d.date &&
                  g.report <= d.checked) &&
              (!g.comparable || progress(g) !== null))),
    )
  );
}
export function findText(d: Strategy, l: Lang) {
  return [
    d.number,
    d.title[l],
    d.period,
    d.clause[l],
    d.amendment[l],
    d.summary[l],
    ...d.goals.map((g) => g.label[l]),
  ].join(" ");
}
