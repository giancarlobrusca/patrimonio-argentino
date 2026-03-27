"use client";

import { useEffect, useRef } from "react";
import type { Artifact } from "@/lib/types";

interface ObjectDetailProps {
  artifact: Artifact;
  onClose: () => void;
}

function DetailField({ label, value }: { label: string; value?: string | number | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wider text-crema/40 font-mono">{label}</dt>
      <dd className="text-sm text-crema/90 mt-0.5">{value}</dd>
    </div>
  );
}

function MiniJourneyMap({ artifact }: { artifact: Artifact }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Map coordinates to canvas (simple mercator-ish projection)
    const lonToX = (lon: number) => ((lon + 180) / 360) * w;
    const latToY = (lat: number) => ((90 - lat) / 180) * h;

    const originLat = artifact.origin.lat || -38.42;
    const originLng = artifact.origin.lng || -63.62;
    const destLat = artifact.currentLocation.lat;
    const destLng = artifact.currentLocation.lng;

    const ox = lonToX(originLng);
    const oy = latToY(originLat);
    const dx = lonToX(destLng);
    const dy = latToY(destLat);

    // Draw a curved arc
    const midX = (ox + dx) / 2;
    const midY = Math.min(oy, dy) - 30;

    // Arc line
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo(midX, midY, dx, dy);
    ctx.strokeStyle = "rgba(196, 163, 90, 0.6)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Origin dot
    ctx.beginPath();
    ctx.arc(ox, oy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#74acdf";
    ctx.fill();
    ctx.strokeStyle = "#e8dcc8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Destination dot
    ctx.beginPath();
    ctx.arc(dx, dy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#c4a35a";
    ctx.fill();
    ctx.strokeStyle = "#e8dcc8";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Labels
    ctx.font = "10px 'Source Sans 3', sans-serif";
    ctx.fillStyle = "#74acdf";
    ctx.fillText(artifact.origin.province || "Argentina", ox + 8, oy + 4);

    ctx.fillStyle = "#c4a35a";
    ctx.fillText(artifact.currentLocation.city, dx + 8, dy + 4);
  }, [artifact]);

  return (
    <div className="bg-fondo rounded border border-borde p-2">
      <p className="text-[10px] text-crema/40 font-mono uppercase tracking-wider mb-1">
        Viaje del objeto
      </p>
      <canvas
        ref={canvasRef}
        width={400}
        height={160}
        className="w-full h-auto"
      />
    </div>
  );
}

export default function ObjectDetail({ artifact, onClose }: ObjectDetailProps) {
  const imgSrc = artifact.imageUrl || artifact.thumbnailUrl;

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative bg-fondo-card border border-borde rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full
                     bg-fondo/80 text-crema/60 hover:text-crema hover:bg-fondo transition-colors border border-borde"
          aria-label="Cerrar"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="md:flex">
          {/* Image */}
          <div className="md:w-1/2 bg-fondo">
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={artifact.title}
                className="w-full h-64 md:h-full object-contain"
              />
            ) : (
              <div className="w-full h-64 md:h-full flex items-center justify-center text-6xl opacity-30">
                🏺
              </div>
            )}
          </div>

          {/* Content */}
          <div className="md:w-1/2 p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold text-crema leading-tight">
                {artifact.title}
              </h2>
              {artifact.culture && (
                <p className="text-dorado font-medium mt-1">{artifact.culture}</p>
              )}
            </div>

            {artifact.description && (
              <p className="text-sm text-crema/70 leading-relaxed">
                {artifact.description}
              </p>
            )}

            <dl className="grid grid-cols-2 gap-3">
              <DetailField label="Tipo" value={artifact.objectType} />
              <DetailField label="Período" value={artifact.period} />
              <DetailField label="Fecha" value={artifact.dateText} />
              <DetailField label="Material" value={artifact.medium} />
              <DetailField label="Clasificación" value={artifact.classification} />
              <DetailField label="Geografía" value={artifact.origin.geographyType} />
            </dl>

            {/* Location info */}
            <div className="border-t border-borde pt-3 space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-celeste mt-0.5">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 21V8l9-5 9 5v13" />
                    <path d="M9 21V12h6v9" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium">{artifact.currentLocation.museum}</p>
                  <p className="text-xs text-crema/50">
                    {artifact.currentLocation.city}, {artifact.currentLocation.country}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="text-tierra mt-0.5">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z" />
                    <circle cx="12" cy="9" r="2.5" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium">
                    {artifact.origin.province || "Argentina"}
                    {artifact.origin.region && (
                      <span className="text-crema/40 font-normal"> — {artifact.origin.region}</span>
                    )}
                  </p>
                  {artifact.origin.locality && (
                    <p className="text-xs text-crema/50">{artifact.origin.locality}</p>
                  )}
                  {artifact.origin.site && (
                    <p className="text-xs text-crema/50">Sitio: {artifact.origin.site}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Mini journey map */}
            <MiniJourneyMap artifact={artifact} />

            {/* Credit & links */}
            <div className="border-t border-borde pt-3 space-y-1">
              {artifact.creditLine && (
                <p className="text-xs text-crema/40">{artifact.creditLine}</p>
              )}
              {artifact.sourceUrl && (
                <a
                  href={artifact.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-dorado hover:text-crema transition-colors"
                >
                  Ver en sitio del museo
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              )}
              {artifact.license && (
                <p className="text-[10px] text-crema/30 font-mono">
                  Licencia: {artifact.license}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
