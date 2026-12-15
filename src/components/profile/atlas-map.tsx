"use client";
import { useState, useEffect, useRef } from "react";
import { regions, type Language, type Entry } from "@/lib/atlas-model";
import { atlasText } from "@/lib/atlas-text";
export default function MapView({
  locale,
  area,
  choose,
  values,
  entries,
  unit,
}: {
  locale: Language;
  area: string;
  choose: (id: string) => void;
  values: Map<string, number>;
  entries: Entry[];
  unit: string;
}) {
  const t = atlasText(locale);
  const [paths, setPaths] = useState<Record<string, string>>(),
    [zoom, size] = useState(1),
    [hover, name] = useState("");
  const pointer = useRef<number[]>([]),
    drag = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/maps/uzbekistan/adm1-v1/boundaries.svg", { signal: controller.signal })
      .then((r) => r.text())
      .then((s) => {
        const doc = new DOMParser().parseFromString(s, "image/svg+xml");
        setPaths(Object.fromEntries(regions.map((r) => [r.id, doc.getElementById(r.id)!.getAttribute("d")!])));
      })
      .catch(() => {
        if (!controller.signal.aborted) setPaths({});
      });
    return () => controller.abort();
  }, []);
  const max = Math.max(...values.values(), 0);
  const fill = (n: number | undefined) =>
    n === undefined
      ? "#d4e0e6"
      : n === 0
        ? "#9de2d0"
        : n <= max / 3
          ? "#66cbb8"
          : n <= (max * 2) / 3
            ? "#20968c"
            : "#06635e";
  return (
    <div className="geo">
      <div className="tools">
        <button aria-label={t.zoomIn} onClick={() => size(Math.min(6, zoom + 0.5))}>
          ＋
        </button>
        <button aria-label={t.zoomOut} onClick={() => size(Math.max(1, zoom - 0.5))}>
          −
        </button>
        <button aria-label={t.fit} onClick={() => size(1)}>
          ↺
        </button>
        <strong>{hover || regions.find((r) => r.id === area)?.names[locale]}</strong>
      </div>
      <div
        className="viewport"
        style={{ touchAction: zoom > 1 ? "none" : "pan-y" }}
        onPointerDown={(e) => {
          pointer.current = [e.clientX, e.clientY, e.currentTarget.scrollLeft, e.currentTarget.scrollTop];
          drag.current = false;
        }}
        onPointerMove={(e) => {
          if (!e.buttons || zoom === 1 || !pointer.current.length) return;
          const [x, y, left, top] = pointer.current;
          if (Math.hypot(x - e.clientX, y - e.clientY) > 5) {
            drag.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.scrollTo(left + x - e.clientX, top + y - e.clientY);
          }
        }}
        onPointerUp={() => (pointer.current = [])}
      >
        {!paths ? (
          <p role="status">{t.loading}</p>
        ) : !paths.andijon ? (
          <p>{t.error}</p>
        ) : (
          <svg viewBox="0 0 960 640" style={{ width: zoom * 100 + "%", maxWidth: "none" }} aria-label={t.map}>
            {regions.map(({ id, names }) => (
              <path
                key={id}
                d={paths[id]}
                fillRule="evenodd"
                fill={fill(values.get(id))}
                stroke="#fff"
                strokeWidth={1.8}
                tabIndex={0}
                role="button"
                aria-pressed={area === id}
                aria-label={names[locale]}
                onPointerEnter={() => name(names[locale])}
                onPointerLeave={() => name("")}
                onFocus={() => name(names[locale])}
                onBlur={() => name("")}
                onClick={() => {
                  if (!drag.current) choose(id);
                }}
                onKeyDown={(e) => {
                  if (["Enter", " "].includes(e.key)) {
                    e.preventDefault();
                    choose(id);
                  }
                }}
              >
                <title>
                  {names[locale]} · {values.get(id) ?? t.empty}
                </title>
              </path>
            ))}
            {entries.map(
              (m) =>
                m.point && (
                  <a key={m.id} href={m.source}>
                    <circle cx={m.point[0]} cy={m.point[1]} r="5" fill="#eb8d21" stroke="white">
                      <title>
                        {t[m.object]} · {m.label}
                      </title>
                    </circle>
                  </a>
                ),
            )}
          </svg>
        )}
      </div>
      <div className="scale">
        {[...new Set(values.values())]
          .sort((a, b) => a - b)
          .map((n) => (
            <span key={n}>
              <i style={{ background: fill(n) }} />
              {n} {unit}
            </span>
          ))}
        <span>
          <i style={{ background: fill(undefined) }} />
          {t.empty}
        </span>
      </div>
      <small>
        <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · Tolegen Akynzhanov ·{" "}
        <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>
      </small>
    </div>
  );
}
