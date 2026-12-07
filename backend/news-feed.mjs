export const newsSources = [
  { id: "campus", label: "universityNav", publisher: "TIQXMMI MTU", page: "https://tiiame.uz/news" },
  { id: "education", label: "education", publisher: "educationMinistry", page: "https://gov.uz/oz/edu/news/news", code: "edu" },
  { id: "water", label: "water", publisher: "waterMinistry", page: "https://gov.uz/oz/suvchi/news/news", code: "suvchi" },
];

const entities = { amp: "&", apos: "'", quot: '"', lt: "<", gt: ">", nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };

function plainText(value) {
  return String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, key) => {
    if (key[0] !== "#") return Object.hasOwn(entities, key) ? entities[key] : entity;
    const code = key[1].toLowerCase() === "x" ? Number.parseInt(key.slice(2), 16) : Number(key.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  }).replace(/\s+/g, " ").trim();
}

function safeImage(value, source) {
  if (typeof value !== "string" || !URL.canParse(value)) return "";
  const url = new URL(value);
  const origin = source.code ? "https://api-portal.gov.uz" : "https://cdn.tiiame.uz";
  const directory = source.code ? "/uploads/" : "/assets/uploads/";
  return url.origin === origin && !url.username && !url.password &&
    url.pathname.startsWith(directory) && /\.(?:avif|jpe?g|png|webp)$/i.test(url.pathname) ? url.href : "";
}

export function normalizeArticles(records, source) {
  if (!Array.isArray(records)) return [];
  const unique = new Map();
  for (const record of records) {
    const id = Number(record?.id);
    const title = plainText(record?.title);
    const date = record?.date;
    if (!Number.isSafeInteger(id) || id < 1 || title.length < 5 || title.length > 260 ||
        typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date || unique.has(id)) continue;
    unique.set(id, { id, title, date, image: safeImage(record.image, source) });
  }
  return [...unique.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 9);
}

export function articleUrl(source, id) {
  return source.code ? `https://gov.uz/oz/${source.code}/news/view/${id}` : `https://tiiame.uz/news?id=${id}`;
}

export function parseUniversityNews(html) {
  const entries = html.split(/(?=<img\b[^>]*\bclass="news__img")/i);
  return entries.flatMap((entry) => {
    if (!/^<img\b/i.test(entry)) return [];
    const link = entry.match(/href="(?:https:\/\/(?:www\.)?tiiame\.uz)?\/news\?id=(\d+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!link) return [];
    const date = entry.slice(link.index + link[0].length).match(/(\d{2})\.(\d{2})\.(\d{4})/);
    if (!date) return [];
    const image = entry.match(/^<img\b[^>]*\bsrc="([^"]+)"/i)?.[1];
    return [{ id: link[1], title: link[2], date: `${date[3]}-${date[2]}-${date[1]}`, image }];
  });
}

export function normalizeSnapshot(snapshot) {
  const result = {};
  for (const source of newsSources) {
    const previous = snapshot?.[source.id];
    const items = normalizeArticles(previous?.items, source);
    if (items.length && typeof previous.checkedAt === "string" && Number.isFinite(Date.parse(previous.checkedAt))) {
      result[source.id] = { checkedAt: new Date(previous.checkedAt).toISOString(), items };
    }
  }
  return result;
}
