import { useState } from "react";

// The public collections mount after the profile has loaded. Store stable IDs,
// never a translated region, organisation name or period, in shared links.
export function useWaterFilters(resource: string, keys: string[], maps: Record<string, Record<string, string>>) {
  const prefix = resource + "_";
  const [filters, store] = useState<Record<string, string>>(() => {
    const params = new URLSearchParams(window.location.search);
    return Object.fromEntries(
      keys.map((key) => {
        const id = params.get(prefix + key) || "";
        return [key, maps[key] ? (Object.keys(maps[key]).find((label) => maps[key][label] === id) ?? "") : id];
      }),
    );
  });
  const [page, changePage] = useState(() => {
    const value = new URLSearchParams(window.location.search).get(prefix + "page") ?? "";
    return /^[1-9]\d{0,6}$/.test(value) ? Number(value) : 1;
  });
  function update(next: Record<string, string>, number: number) {
    const url = new URL(window.location.href);
    for (const key of keys) {
      const value = next[key];
      if (value) url.searchParams.set(prefix + key, maps[key]?.[value] ?? value);
      else url.searchParams.delete(prefix + key);
    }
    if (number > 1) url.searchParams.set(prefix + "page", String(number));
    else url.searchParams.delete(prefix + "page");
    window.history.replaceState(null, "", url);
    store(next);
    changePage(number);
  }
  return { filters, page, update, setPage: (number: number) => update(filters, number) };
}
