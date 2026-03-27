import artifactsJson from "@/data/artifacts.json";
import type { Artifact, ArtifactsData, MuseumGroup, ProvinceGroup, Filters } from "./types";

const data = artifactsJson as ArtifactsData;

export const artifacts: Artifact[] = data.artifacts;

export function getMuseumGroups(items: Artifact[]): MuseumGroup[] {
  const map = new Map<string, MuseumGroup>();
  for (const a of items) {
    const key = a.currentLocation.museum;
    if (!map.has(key)) {
      map.set(key, {
        museum: a.currentLocation.museum,
        city: a.currentLocation.city,
        country: a.currentLocation.country,
        lat: a.currentLocation.lat,
        lng: a.currentLocation.lng,
        count: 0,
        artifacts: [],
      });
    }
    const g = map.get(key)!;
    g.count++;
    g.artifacts.push(a);
  }
  return Array.from(map.values());
}

export function getProvinceGroups(items: Artifact[]): ProvinceGroup[] {
  const map = new Map<string, ProvinceGroup>();
  for (const a of items) {
    const prov = a.origin.province || "(sin provincia)";
    if (!map.has(prov)) {
      map.set(prov, { province: prov, count: 0, artifacts: [] });
    }
    const g = map.get(prov)!;
    g.count++;
    g.artifacts.push(a);
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

export function filterArtifacts(all: Artifact[], filters: Filters): Artifact[] {
  return all.filter((a) => {
    if (filters.museum && a.currentLocation.museum !== filters.museum) return false;
    if (filters.province && (a.origin.province || "(sin provincia)") !== filters.province) return false;
    if (filters.objectType && a.objectType !== filters.objectType) return false;
    return true;
  });
}

export function getUniqueValues(items: Artifact[], key: "museum" | "province" | "objectType"): string[] {
  const set = new Set<string>();
  for (const a of items) {
    if (key === "museum") set.add(a.currentLocation.museum);
    else if (key === "province") set.add(a.origin.province || "(sin provincia)");
    else if (key === "objectType") set.add(a.objectType);
  }
  return Array.from(set).sort();
}

export function getStats(items: Artifact[]) {
  const museums = new Set(items.map((a) => a.currentLocation.museum));
  const countries = new Set(items.map((a) => a.currentLocation.country));
  const provinces = new Set(
    items.filter((a) => a.origin.province).map((a) => a.origin.province)
  );
  return {
    total: items.length,
    museums: museums.size,
    countries: countries.size,
    provinces: provinces.size,
  };
}
