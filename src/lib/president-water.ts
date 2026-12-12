import { topics, type Reform } from "@/types/president-water";

const months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

export function formatDate(iso: string) {
  const [year, month, day] = iso.split("-");
  return `${year}-yil ${Number(day)}-${months[Number(month) - 1]}`;
}

export function formatNumber(value: number) {
  const [whole, fraction] = String(value).split(".");
  const formatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  return fraction ? `${formatted},${fraction}` : formatted;
}

export function normalize(text: string) {
  return text.toLowerCase().normalize("NFKC").replace(/['‘’ʻʼ‛`´]/gu, "").replace(/[‐‑‒–—]/gu, "-");
}

export function matchesText(query: string, text: string) {
  const haystack = normalize(text);
  return queryTerms(query).every((term) => haystack.includes(term));
}

function searchIndex(event: Reform, labels:Record<string,string>) {
  return normalize([
    event.title, event.summary, event.date, formatDate(event.date), event.region, event.document?.number, event.referenceNumber,
    event.document?.title, ...event.tags, ...event.topics.map((topic) => labels[topic]),
    ...Object.values(event.details),
  ].join(" "));
}

function queryTerms(query: string) {
  return normalize(query).trim().split(/\s+/).filter(Boolean);
}

export function indexReforms(events: Reform[],labels:Record<string,string>=topics) {
  return events.map((event) => ({ event, text: searchIndex(event,labels) }));
}

export function filterReforms(index: ReturnType<typeof indexReforms>, filters: { query: string; year: string; topic: string; region?: string }) {
  const terms = queryTerms(filters.query);
  const selectedYear = index.filter(({ event }) => !filters.year || event.date.startsWith(filters.year));
  const matches = selectedYear.filter(({ event, text }) =>
    (!filters.topic || event.topics.some((topic) => topic === filters.topic)) &&
    (!filters.region || normalize(event.region) === normalize(filters.region)) && terms.every((term) => text.includes(term)),
  );
  return { matches, hasYear: selectedYear.length > 0 };
}
