"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { MuseumGroup } from "@/lib/types";

interface WorldMapProps {
  museums: MuseumGroup[];
  activeMuseum: string | null;
  onMuseumHover: (museum: string | null) => void;
  onMuseumClick: (museum: string | null) => void;
}

export default function WorldMap({
  museums,
  activeMuseum,
  onMuseumHover,
  onMuseumClick,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [30, 0],
      zoom: 2,
      minZoom: 2,
      maxZoom: 8,
      zoomControl: true,
      attributionControl: true,
      worldCopyJump: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 20,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update markers when museums change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    for (const museum of museums) {
      const isActive = activeMuseum === museum.museum;
      const icon = L.divIcon({
        className: "",
        html: `<div class="museum-marker ${isActive ? "active" : ""}">${museum.count}</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const marker = L.marker([museum.lat, museum.lng], { icon }).addTo(map);

      marker.bindTooltip(
        `<strong>${museum.museum}</strong><br/>
         ${museum.city}, ${museum.country}<br/>
         <span style="color:#c4a35a">${museum.count} objetos</span>`,
        {
          className: "province-tooltip",
          direction: "top",
          offset: [0, -20],
        }
      );

      marker.on("mouseover", () => onMuseumHover(museum.museum));
      marker.on("mouseout", () => onMuseumHover(null));
      marker.on("click", () => {
        onMuseumClick(activeMuseum === museum.museum ? null : museum.museum);
      });

      markersRef.current.set(museum.museum, marker);
    }
  }, [museums, activeMuseum, onMuseumHover, onMuseumClick]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full rounded-lg overflow-hidden" />
      <div className="absolute top-3 left-3 z-[400]">
        <h3 className="font-display text-xs font-semibold text-crema/60 uppercase tracking-widest">
          Dónde están
        </h3>
      </div>
    </div>
  );
}
