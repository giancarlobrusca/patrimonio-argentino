"use client";

interface StatsPanelProps {
  total: number;
  museums: number;
  countries: number;
  provinces: number;
}

export default function StatsPanel({ total, museums, countries, provinces }: StatsPanelProps) {
  const stats = [
    { value: total, label: "objetos" },
    { value: museums, label: "museos" },
    { value: countries, label: "países" },
    { value: provinces, label: "provincias" },
  ];

  return (
    <div className="flex items-center justify-center gap-2 text-sm font-mono text-crema/70 py-3 flex-wrap">
      {stats.map((s, i) => (
        <span key={s.label} className="flex items-center gap-1">
          {i > 0 && <span className="text-dorado/40 mx-1">·</span>}
          <span className="text-dorado font-bold text-base">{s.value}</span>
          <span>{s.label}</span>
        </span>
      ))}
    </div>
  );
}
