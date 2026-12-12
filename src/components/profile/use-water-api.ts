"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

type RequestResult<T> = { state: "success"; data: T } | { state: "error" };

export function useWaterApi<T>(path: string | null, delay = 0) {
  const locale = useLocale();
  const url = path && !path.includes("/editor") ? path + (path.includes("?") ? "&" : "?") + "locale=" + locale : path;
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ url: string; attempt: number; result: RequestResult<T> }>();

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await fetch(url, { signal: controller.signal, cache: "no-store" });
        if (!result.ok) throw new Error(`Request failed (${result.status})`);
        const data: T = await result.json();
        if (!controller.signal.aborted) setResponse({ url, attempt, result: { state: "success", data } });
      } catch {
        if (!controller.signal.aborted) setResponse({ url, attempt, result: { state: "error" } });
      }
    }, delay);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [url, attempt, delay]);

  const result = response && response.url === url && response.attempt === attempt ? response.result : { state: "loading" as const };
  return { ...result, retry: () => setAttempt((previous) => previous + 1) };
}
