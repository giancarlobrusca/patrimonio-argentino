"use client";

import { useState, useMemo, useCallback } from "react";
import {
  artifacts,
  filterArtifacts,
  getMuseumGroups,
  getProvinceGroups,
  getUniqueValues,
  getStats,
} from "@/lib/data";
import type { Artifact, Filters } from "@/lib/types";
import MapSection from "@/components/MapSection";
import StatsPanel from "@/components/StatsPanel";
import FilterPanel from "@/components/FilterPanel";
import ObjectCard from "@/components/ObjectCard";
import ObjectDetail from "@/components/ObjectDetail";

export default function Home() {
  const [filters, setFilters] = useState<Filters>({
    museum: null,
    province: null,
    objectType: null,
  });
  const [hoveredMuseum, setHoveredMuseum] = useState<string | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);

  // Filtered artifacts
  const filtered = useMemo(() => filterArtifacts(artifacts, filters), [filters]);

  // Derived data
  const museumGroups = useMemo(() => getMuseumGroups(filtered), [filtered]);
  const provinceGroups = useMemo(() => getProvinceGroups(filtered), [filtered]);
  const stats = useMemo(() => getStats(filtered), [filtered]);

  // Filter options (from full dataset, not filtered)
  const allMuseums = useMemo(() => getUniqueValues(artifacts, "museum"), []);
  const allProvinces = useMemo(() => getUniqueValues(artifacts, "province"), []);
  const allTypes = useMemo(() => getUniqueValues(artifacts, "objectType"), []);

  // Cross-map highlighting: when hovering a museum, highlight its provinces
  const highlightedProvinces = useMemo(() => {
    if (hoveredMuseum) {
      const group = museumGroups.find((g) => g.museum === hoveredMuseum);
      if (group) {
        return [...new Set(group.artifacts.map((a) => a.origin.province).filter(Boolean) as string[])];
      }
    }
    if (hoveredProvince) return [hoveredProvince];
    return [];
  }, [hoveredMuseum, hoveredProvince, museumGroups]);

  // Artifacts connected for the overlay (when hovering)
  const connectedArtifacts = useMemo(() => {
    if (hoveredMuseum) {
      const group = museumGroups.find((g) => g.museum === hoveredMuseum);
      return group?.artifacts || [];
    }
    if (hoveredProvince) {
      return filtered.filter((a) => a.origin.province === hoveredProvince);
    }
    return [];
  }, [hoveredMuseum, hoveredProvince, museumGroups, filtered]);

  // Museum click → set filter
  const handleMuseumClick = useCallback(
    (museum: string | null) => {
      setFilters((f) => ({ ...f, museum: f.museum === museum ? null : museum }));
    },
    []
  );

  // Province click → set filter
  const handleProvinceClick = useCallback(
    (province: string | null) => {
      setFilters((f) => ({ ...f, province: f.province === province ? null : province }));
    },
    []
  );

  return (
    <>
    {/* Mobile blocker */}
    <div className="md:hidden fixed inset-0 z-[10000] bg-fondo flex flex-col items-center justify-center p-8 text-center">
      <span className="text-5xl mb-6">🗺️</span>
      <h1 className="font-display text-2xl font-bold mb-2">
        <span className="text-crema">Patrimonio</span>{" "}
        <span className="text-dorado">Disperso</span>
      </h1>
      <p className="text-crema/60 text-sm leading-relaxed max-w-xs mt-4">
        Esta web no se visualiza bien en celulares todavía. Por favor visitala desde una computadora de escritorio.
      </p>
      <div className="mt-8 flex items-center gap-2 text-crema/30 text-xs font-mono">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
        Abrí en desktop
      </div>
    </div>

    <div className="min-h-screen flex flex-col hidden md:flex">
      {/* Header */}
      <header className="border-b border-borde px-4 py-4 md:py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              <span className="text-crema">Patrimonio</span>{" "}
              <span className="text-dorado">Disperso</span>
            </h1>
            <p className="text-xs md:text-sm text-crema/40 mt-0.5 font-body">
              Reliquias argentinas en museos del mundo
            </p>
          </div>
          <div className="hidden md:block text-right">
            <p className="text-[10px] text-crema/30 font-mono uppercase tracking-widest">
              Artefactos culturales · Arqueológicos · Paleontológicos
            </p>
          </div>
        </div>
      </header>

      {/* Stats */}
      <StatsPanel {...stats} />

      {/* Maps */}
      <MapSection
        museums={museumGroups}
        provinceGroups={provinceGroups}
        activeMuseum={filters.museum}
        activeProvince={filters.province}
        highlightedProvinces={highlightedProvinces}
        connectedArtifacts={connectedArtifacts}
        onMuseumHover={setHoveredMuseum}
        onMuseumClick={handleMuseumClick}
        onProvinceHover={setHoveredProvince}
        onProvinceClick={handleProvinceClick}
      />

      {/* Filters */}
      <FilterPanel
        filters={filters}
        onChange={setFilters}
        museums={allMuseums}
        provinces={allProvinces}
        objectTypes={allTypes}
      />

      {/* Object Grid */}
      <section className="flex-1 px-4 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg text-crema/80">
              {filtered.length === artifacts.length
                ? "Todos los objetos"
                : `${filtered.length} objeto${filtered.length !== 1 ? "s" : ""} encontrado${filtered.length !== 1 ? "s" : ""}`}
            </h2>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16 text-crema/40">
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-display text-lg">No se encontraron objetos</p>
              <p className="text-sm mt-1">Probá cambiando los filtros</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filtered.map((artifact) => (
                <ObjectCard
                  key={artifact.id}
                  artifact={artifact}
                  onClick={setSelectedArtifact}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-borde px-4 py-4 text-center">
        <p className="text-xs text-crema/30">
          Datos: Metropolitan Museum of Art (CC0) · Natural History Museum · Kunstkámera
        </p>
        <p className="text-[10px] text-crema/20 mt-1">
          Patrimonio Disperso — Un proyecto de visualización del patrimonio cultural argentino
        </p>
      </footer>

      {/* Detail Modal */}
      {selectedArtifact && (
        <ObjectDetail
          artifact={selectedArtifact}
          onClose={() => setSelectedArtifact(null)}
        />
      )}
    </div>
    </>
  );
}
