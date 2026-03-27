"use client";

import type { Filters } from "@/lib/types";

interface FilterPanelProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
  museums: string[];
  provinces: string[];
  objectTypes: string[];
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | null;
  options: string[];
  onChange: (v: string | null) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] uppercase tracking-wider text-crema/40 font-mono">
        {label}
      </label>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value || null)}
        className="bg-fondo-card border border-borde rounded px-3 py-1.5 text-sm text-crema
                   focus:border-dorado focus:outline-none focus:ring-1 focus:ring-dorado/30
                   appearance-none cursor-pointer hover:border-crema/30 transition-colors"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23e8dcc8' opacity='0.5' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 8px center",
          paddingRight: "28px",
        }}
      >
        <option value="">Todos</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function FilterPanel({
  filters,
  onChange,
  museums,
  provinces,
  objectTypes,
}: FilterPanelProps) {
  const hasFilters = filters.museum || filters.province || filters.objectType;

  return (
    <div className="flex flex-wrap items-end gap-4 px-4 py-3 border-y border-borde">
      <FilterSelect
        label="Museo"
        value={filters.museum}
        options={museums}
        onChange={(museum) => onChange({ ...filters, museum })}
      />
      <FilterSelect
        label="Provincia de origen"
        value={filters.province}
        options={provinces}
        onChange={(province) => onChange({ ...filters, province })}
      />
      <FilterSelect
        label="Tipo de objeto"
        value={filters.objectType}
        options={objectTypes}
        onChange={(objectType) => onChange({ ...filters, objectType })}
      />
      {hasFilters && (
        <button
          onClick={() => onChange({ museum: null, province: null, objectType: null })}
          className="text-xs text-dorado hover:text-crema transition-colors px-2 py-1.5 border border-dorado/30 rounded hover:border-dorado"
        >
          Limpiar filtros
        </button>
      )}
    </div>
  );
}
