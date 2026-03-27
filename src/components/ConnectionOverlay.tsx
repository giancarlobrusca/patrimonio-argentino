"use client";

import { useEffect, useRef } from "react";
import type { Artifact } from "@/lib/types";

interface ConnectionOverlayProps {
  artifacts: Artifact[];
  visible: boolean;
}

export default function ConnectionOverlay({ artifacts, visible }: ConnectionOverlayProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !visible || artifacts.length === 0) return;

    // We draw abstract decorative arcs — since the two maps are side-by-side divs
    // and we can't easily get pixel coords from Leaflet across two maps,
    // we draw symbolic arcs connecting left panel (world) to right panel (Argentina)
    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    // Midpoint is the gap between the two maps
    const midX = w / 2;

    // Create arcs from left side to right side
    const uniqueProvinces = [...new Set(artifacts.map((a) => a.origin.province).filter(Boolean))];
    const paths: string[] = [];

    uniqueProvinces.forEach((_, i) => {
      const t = uniqueProvinces.length > 1 ? i / (uniqueProvinces.length - 1) : 0.5;
      const y1 = h * 0.2 + t * h * 0.6;
      const y2 = h * 0.15 + t * h * 0.7;
      const cpY = Math.min(y1, y2) - 20 - i * 5;

      paths.push(
        `M ${midX - w * 0.35} ${y1} Q ${midX} ${cpY} ${midX + w * 0.35} ${y2}`
      );
    });

    svg.innerHTML = paths
      .map(
        (d, i) => `
        <path
          d="${d}"
          fill="none"
          stroke="url(#conn-gradient)"
          stroke-width="1.5"
          opacity="${0.4 + (i * 0.1)}"
          stroke-dasharray="6 4"
        >
          <animate attributeName="stroke-dashoffset" values="0;-20" dur="2s" repeatCount="indefinite"/>
        </path>`
      )
      .join("") +
      `<defs>
        <linearGradient id="conn-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#c4a35a" stop-opacity="0.8"/>
          <stop offset="50%" stop-color="#e8dcc8" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="#74acdf" stop-opacity="0.8"/>
        </linearGradient>
      </defs>`;
  }, [artifacts, visible]);

  if (!visible || artifacts.length === 0) return null;

  return (
    <svg
      ref={svgRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-[500]"
      preserveAspectRatio="none"
    />
  );
}
