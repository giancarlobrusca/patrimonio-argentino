"use client";

import type { Artifact } from "@/lib/types";

function PlaceholderIcon({ objectType }: { objectType: string }) {
  const lower = objectType.toLowerCase();

  let icon: string;
  if (lower.includes("fósil") || lower.includes("fossil") || lower.includes("paleont")) {
    icon = "🦴";
  } else if (lower.includes("herramienta") || lower.includes("tool") || lower.includes("lítica")) {
    icon = "🪨";
  } else if (lower.includes("textil") || lower.includes("textile") || lower.includes("poncho")) {
    icon = "🧶";
  } else if (lower.includes("metal") || lower.includes("plata") || lower.includes("oro")) {
    icon = "⚱️";
  } else {
    icon = "🏺";
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-fondo-card to-fondo gap-2">
      <span className="text-4xl opacity-60">{icon}</span>
      <span className="text-[10px] text-crema/30 font-mono uppercase tracking-wider">
        {objectType.length > 24 ? objectType.slice(0, 24) + "..." : objectType}
      </span>
    </div>
  );
}

interface ObjectCardProps {
  artifact: Artifact;
  onClick: (artifact: Artifact) => void;
}

export default function ObjectCard({ artifact, onClick }: ObjectCardProps) {
  const { title, culture, objectType, currentLocation, origin, thumbnailUrl, imageUrl } = artifact;
  const imgSrc = thumbnailUrl || imageUrl;

  return (
    <button
      onClick={() => onClick(artifact)}
      className="group text-left bg-fondo-card border border-borde rounded-lg overflow-hidden
                 hover:border-dorado/50 hover:bg-fondo-hover transition-all duration-200
                 focus:outline-none focus:ring-1 focus:ring-dorado/50"
    >
      <div className="aspect-[4/3] overflow-hidden relative">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <PlaceholderIcon objectType={objectType} />
        )}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent h-12" />
      </div>

      <div className="p-3 space-y-1.5">
        <h3 className="font-display text-sm font-semibold text-crema leading-tight line-clamp-2 group-hover:text-dorado transition-colors">
          {title}
        </h3>

        {culture && (
          <p className="text-xs text-dorado/80 font-medium">{culture}</p>
        )}

        <div className="flex items-center justify-between text-[11px] text-crema/50 pt-1">
          <span className="flex items-center gap-1 truncate">
            <svg className="w-3 h-3 text-celeste/60 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21V8l9-5 9 5v13" />
              <path d="M9 21V12h6v9" />
            </svg>
            <span className="truncate">{currentLocation.city}</span>
          </span>

          {origin.province && (
            <span className="flex items-center gap-1 truncate">
              <svg className="w-3 h-3 text-tierra/60 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              <span className="truncate">{origin.province}</span>
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
