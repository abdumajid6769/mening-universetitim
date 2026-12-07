"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function StatisticChart({
  observations,
  label,
  locale,
}: {
  observations: readonly { readonly period: string; readonly value: number }[];
  label: string;
  locale: string;
}) {
  const number = new Intl.NumberFormat(locale);
  const formatValue = (value: number) => number.format(value);

  return (
    <>
      <div className="statistic-chart" aria-hidden="true">
        <ResponsiveContainer height="100%" width="100%">
          <LineChart data={[...observations]} accessibilityLayer={false} margin={{ top: 8, right: 16 }}>
            <CartesianGrid vertical={false} stroke="#dbe5eb" />
            <XAxis dataKey="period" minTickGap={20} />
            <YAxis width="auto" tickFormatter={formatValue} />
            <Tooltip formatter={(value) => typeof value === "number" ? formatValue(value) : value} />
            <Line type="linear" dataKey="value" name={label} stroke="#176B9B" strokeWidth={2} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <dl className="observation-list" aria-label={label}>
        {observations.map(({ period, value }) => (
          <div key={period}><dt>{period}</dt><dd>{formatValue(value)}</dd></div>
        ))}
      </dl>
    </>
  );
}
