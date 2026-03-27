"use client";

import dynamic from "next/dynamic";
import type { MuseumGroup, ProvinceGroup, Artifact } from "@/lib/types";
import ConnectionOverlay from "./ConnectionOverlay";

const WorldMap = dynamic(() => import("./WorldMap"), { ssr: false });
const ArgentinaMap = dynamic(() => import("./ArgentinaMap"), { ssr: false });

interface MapSectionProps {
  museums: MuseumGroup[];
  provinceGroups: ProvinceGroup[];
  activeMuseum: string | null;
  activeProvince: string | null;
  highlightedProvinces: string[];
  connectedArtifacts: Artifact[];
  onMuseumHover: (museum: string | null) => void;
  onMuseumClick: (museum: string | null) => void;
  onProvinceHover: (province: string | null) => void;
  onProvinceClick: (province: string | null) => void;
}

export default function MapSection({
  museums,
  provinceGroups,
  activeMuseum,
  activeProvince,
  highlightedProvinces,
  connectedArtifacts,
  onMuseumHover,
  onMuseumClick,
  onProvinceHover,
  onProvinceClick,
}: MapSectionProps) {
  return (
    <div className="relative">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
        <div className="h-[350px] md:h-[450px] rounded-lg border border-borde overflow-hidden">
          <WorldMap
            museums={museums}
            activeMuseum={activeMuseum}
            onMuseumHover={onMuseumHover}
            onMuseumClick={onMuseumClick}
          />
        </div>
        <div className="h-[350px] md:h-[450px] rounded-lg border border-borde overflow-hidden">
          <ArgentinaMap
            provinceGroups={provinceGroups}
            highlightedProvinces={highlightedProvinces}
            activeProvince={activeProvince}
            onProvinceHover={onProvinceHover}
            onProvinceClick={onProvinceClick}
          />
        </div>
      </div>
      {/* Connection lines overlay — only visible on desktop */}
      <div className="hidden md:block">
        <ConnectionOverlay
          artifacts={connectedArtifacts}
          visible={connectedArtifacts.length > 0}
        />
      </div>
    </div>
  );
}
