import { articleUrl, newsSources } from "../../backend/news-feed.mjs";

export function renderNews(snapshot, { t, escape, time, lang }) {
  const checkedAt = newsSources.map(({ id }) => snapshot[id]?.checkedAt ?? "").sort().at(-1);
  const refreshedFormat = new Intl.DateTimeFormat(lang, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tashkent",
  });
  const rows = Math.max(0, ...newsSources.map(({ id }) => snapshot[id]?.items.length ?? 0));
  const entries = Array.from({ length: rows }, (_, index) => newsSources.flatMap((source) => {
    const article = snapshot[source.id]?.items[index];
    return article ? [{ article, source }] : [];
  })).flat();

  return {
    liveNewsMeta: checkedAt
      ? `<p class="newsroom-date">${t("newsChecked")} <time datetime="${checkedAt}">${escape(refreshedFormat.format(new Date(checkedAt)))}</time></p>`
      : "",
    liveNewsCards: entries.map(({ article, source }) => {
      const image = article.image
        ? `\n              <div class="headline-image"><img src="${escape(article.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></div>`
        : "";
      const publisher = source.code ? t(source.publisher) : escape(source.publisher);
      return `<article class="headline-card" data-item="${source.id}">
            <a class="headline-link" href="${articleUrl(source, article.id)}">${image}
              <div class="headline-copy">
                <div class="headline-meta"><span>${t(source.label)}</span>${time(article.date)}</div>
                <h3 lang="uz-Latn">${escape(article.title)}</h3>
                <div class="headline-source"><span>${publisher}</span><span aria-hidden="true">↗</span></div>
              </div>
            </a>
          </article>`;
    }).join("\n          "),
    liveNewsSources: newsSources.map((source) => `<a href="${source.page}">${source.code ? t(source.publisher) : escape(source.publisher)}</a>`).join(""),
  };
}
