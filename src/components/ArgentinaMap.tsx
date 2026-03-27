"use client";

import { useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import type { ProvinceGroup } from "@/lib/types";

interface ArgentinaMapProps {
  provinceGroups: ProvinceGroup[];
  highlightedProvinces: string[];
  activeProvince: string | null;
  onProvinceHover: (province: string | null) => void;
  onProvinceClick: (province: string | null) => void;
}

function getProvinceColor(count: number, isHighlighted: boolean): string {
  if (isHighlighted) return "#c4a35a";
  if (count === 0) return "transparent";
  if (count <= 1) return "rgba(116, 172, 223, 0.25)";
  if (count <= 3) return "rgba(116, 172, 223, 0.4)";
  if (count <= 5) return "rgba(116, 172, 223, 0.55)";
  return "rgba(116, 172, 223, 0.7)";
}

function getProvinceBorder(isHighlighted: boolean, isActive: boolean): string {
  if (isActive) return "#c4a35a";
  if (isHighlighted) return "#c4a35a";
  return "rgba(232, 220, 200, 0.15)";
}

// Normalize province name for matching (remove accents, lowercase)
function normalizeProvName(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s]/g, "")
    .trim();
}

export default function ArgentinaMap({
  provinceGroups,
  highlightedProvinces,
  activeProvince,
  onProvinceHover,
  onProvinceClick,
}: ArgentinaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const geoDataRef = useRef<GeoJSON.FeatureCollection | null>(null);

  // Create lookup from province name to count
  const provinceCountMap = useCallback(() => {
    const m = new Map<string, number>();
    for (const g of provinceGroups) {
      m.set(normalizeProvName(g.province), g.count);
    }
    return m;
  }, [provinceGroups]);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-38.5, -63.5],
      zoom: 4,
      minZoom: 3,
      maxZoom: 8,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png", {
      subdomains: "abcd",
      maxZoom: 20,
    }).addTo(map);

    mapRef.current = map;

    // Load GeoJSON
    fetch("/argentina.geojson")
      .then((r) => r.json())
      .then((data: GeoJSON.FeatureCollection) => {
        geoDataRef.current = data;
        updateGeoLayer();
      })
      .catch((err) => console.warn("Failed to load argentina.geojson:", err));

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateGeoLayer = useCallback(() => {
    const map = mapRef.current;
    const data = geoDataRef.current;
    if (!map || !data) return;

    // Remove existing layer
    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
    }

    const countMap = provinceCountMap();

    const layer = L.geoJSON(data, {
      style: (feature) => {
        if (!feature) return {};
        const name = feature.properties?.NAME_1 || feature.properties?.name || feature.properties?.NAME || "";
        const normName = normalizeProvName(name);
        const count = countMap.get(normName) || 0;
        const isHighlighted = highlightedProvinces.some(
          (p) => normalizeProvName(p) === normName
        );
        const isActive = activeProvince
          ? normalizeProvName(activeProvince) === normName
          : false;

        return {
          fillColor: getProvinceColor(count, isHighlighted),
          fillOpacity: 1,
          color: getProvinceBorder(isHighlighted, isActive),
          weight: isActive ? 2.5 : isHighlighted ? 2 : 0.8,
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const name = feature.properties?.NAME_1 || feature.properties?.name || feature.properties?.NAME || "";
        const normName = normalizeProvName(name);
        const count = countMap.get(normName) || 0;

        featureLayer.bindTooltip(
          `<strong>${name}</strong>${count > 0 ? `<br/><span style="color:#c4a35a">${count} objeto${count !== 1 ? "s" : ""}</span>` : ""}`,
          { className: "province-tooltip", sticky: true }
        );

        featureLayer.on("mouseover", () => {
          if (count > 0) onProvinceHover(name);
        });
        featureLayer.on("mouseout", () => onProvinceHover(null));
        featureLayer.on("click", () => {
          if (count > 0) {
            onProvinceClick(activeProvince === name ? null : name);
          }
        });
      },
    }).addTo(map);

    geoLayerRef.current = layer;
  }, [provinceCountMap, highlightedProvinces, activeProvince, onProvinceHover, onProvinceClick]);

  // Re-render GeoJSON when data/highlights change
  useEffect(() => {
    updateGeoLayer();
  }, [updateGeoLayer]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full rounded-lg overflow-hidden" />
      <div className="absolute top-3 left-3 z-[400]">
        <h3 className="font-display text-xs font-semibold text-crema/60 uppercase tracking-widest">
          De dónde vienen
        </h3>
      </div>
    </div>
  );
}
