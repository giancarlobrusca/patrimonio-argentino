/**
 * build-dataset.ts
 *
 * Pipeline de datos para Patrimonio Disperso.
 * 1. Fetchea objetos argentinos del Met Museum API
 * 2. Normaliza al schema Artifact
 * 3. Geocodifica orígenes (provincia, región, coordenadas)
 * 4. Mergea con datos curados (Kunstkámera, NHM, etc.)
 * 5. Genera src/data/artifacts.json
 */

import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Artifact {
  id: string;
  sourceMuseum: string;
  sourceId: string;
  sourceUrl: string;
  title: string;
  description?: string;
  objectType: string;
  culture?: string;
  period?: string;
  dateText?: string;
  dateStart?: number;
  dateEnd?: number;
  medium?: string;
  classification?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  currentLocation: {
    museum: string;
    city: string;
    country: string;
    lat: number;
    lng: number;
  };
  origin: {
    province?: string;
    locality?: string;
    region?: string;
    site?: string;
    lat?: number;
    lng?: number;
    geographyType?: string;
  };
  creditLine?: string;
  acquisitionDate?: string;
  license?: string;
}

interface MetSearchResult {
  total: number;
  objectIDs: number[] | null;
}

interface MetObject {
  objectID: number;
  title: string;
  objectName: string;
  country: string;
  state: string;
  city: string;
  region: string;
  subregion: string;
  geographyType: string;
  culture: string;
  period: string;
  objectDate: string;
  objectBeginDate: number;
  objectEndDate: number;
  medium: string;
  classification: string;
  department: string;
  primaryImage: string;
  primaryImageSmall: string;
  objectURL: string;
  creditLine: string;
  accessionYear: string;
  isPublicDomain: boolean;
  [key: string]: unknown;
}

interface ProvinceData {
  lat: number;
  lng: number;
  region: string;
}

interface SiteData {
  lat: number;
  lng: number;
  province: string;
}

interface GeoDb {
  provinces: Record<string, ProvinceData>;
  known_sites: Record<string, SiteData>;
  region_keywords: Record<string, string[]>;
}

// ─── Config ──────────────────────────────────────────────────────────────────

const MET_API = "https://collectionapi.metmuseum.org/public/collection/v1";

// Text searches (q=...)
const TEXT_QUERIES = [
  "Argentina",
  "Argentine",
  "Patagonia",
  "Buenos Aires",
  "Catamarca",
];

// Culture searches (artistOrCulture=true&q=...)
const CULTURE_QUERIES = [
  "Condorhuasi",
  "Diaguita",
  "Santa Maria",
  "Aguada",
  "Belen",
  "Cienaga",
  "Alamito",
  "Mapuche",
  "Guarani",
  "Tehuelche",
  "Selknam",
  "Calchaquí",
];

const CONCURRENT_FETCHES = 20;
const DELAY_BETWEEN_BATCHES_MS = 300;

// Culture → province fallback for geocoding when state is missing
const CULTURE_PROVINCE_MAP: Record<string, string> = {
  "condorhuasi": "Catamarca",
  "condorhuasi-alamito": "Catamarca",
  "alamito": "Catamarca",
  "ciénaga": "Catamarca",
  "cienaga": "Catamarca",
  "ciénaga or la aguada": "Catamarca",
  "la aguada": "Catamarca",
  "aguada": "Catamarca",
  "santa maría": "Catamarca",
  "santa maria": "Catamarca",
  "santamariana": "Catamarca",
  "belén": "Catamarca",
  "belen": "Catamarca",
  "diaguita": "Catamarca",
  "calchaquí": "Catamarca",
  "calchaqui": "Catamarca",
  "tierra del fuego": "Tierra del Fuego",
  "selk'nam": "Tierra del Fuego",
  "selknam": "Tierra del Fuego",
  "yagán": "Tierra del Fuego",
  "yamana": "Tierra del Fuego",
  "tehuelche": "Santa Cruz",
  "mapuche": "Neuquén",
  "guaraní": "Misiones",
  "guarani": "Misiones",
  "querandí": "Buenos Aires",
  "querandi": "Buenos Aires",
  "comechingón": "Córdoba",
  "comechingon": "Córdoba",
};

const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(ROOT, "src/data");

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchJson<T>(url: string, retries = 3): Promise<T | null> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 429) {
        console.warn(`  ⏳ Rate limited, waiting 2s...`);
        await sleep(2000);
        continue;
      }
      if (!res.ok) {
        console.warn(`  ⚠ HTTP ${res.status} for ${url}`);
        return null;
      }
      return (await res.json()) as T;
    } catch (err) {
      if (attempt < retries - 1) {
        await sleep(1000 * (attempt + 1));
      } else {
        console.warn(`  ✗ Failed after ${retries} attempts: ${url}`);
        return null;
      }
    }
  }
  return null;
}

// ─── Met Museum Fetch ────────────────────────────────────────────────────────

async function searchMet(
  query: string,
  opts?: { artistOrCulture?: boolean }
): Promise<number[]> {
  const params = new URLSearchParams({ q: query });
  if (opts?.artistOrCulture) params.set("artistOrCulture", "true");
  const url = `${MET_API}/search?${params}`;
  const label = opts?.artistOrCulture ? `culture="${query}"` : `"${query}"`;
  console.log(`🔍 Buscando en Met: ${label}`);
  const result = await fetchJson<MetSearchResult>(url);
  const ids = result?.objectIDs ?? [];
  console.log(`   → ${ids.length} resultados`);
  return ids;
}

async function fetchMetObject(id: number): Promise<MetObject | null> {
  return fetchJson<MetObject>(`${MET_API}/objects/${id}`);
}

function isArgentineObject(obj: MetObject): boolean {
  const countryLower = (obj.country || "").toLowerCase();

  // Direct country match
  if (countryLower === "argentina") return true;

  // Check all geo/culture fields for Argentine indicators
  const fields = [
    obj.culture,
    obj.region,
    obj.subregion,
    obj.state,
    obj.city,
  ]
    .filter(Boolean)
    .map((f) => f.toLowerCase());

  const argentineIndicators = [
    "argentina",
    "argentine",
    "diaguita",
    "calchaquí",
    "calchaqui",
    "mapuche",
    "guaraní",
    "guarani",
    "patagonia",
    "patagonian",
    "tehuelche",
    "selk'nam",
    "selknam",
    "quilmes",
    "condorhuasi",
    "alamito",
    "santa maría",
    "santa maria",
    "aguada",
    "ciénaga",
    "cienaga",
    "belén",
    "belen",
    "comechingón",
    "comechingon",
    "tierra del fuego",
    "yagán",
    "yamana",
    "querandí",
  ];

  // For culture-based matches, require country to be Argentina or empty/South America
  const cultureLower = (obj.culture || "").toLowerCase();
  const cultureMatch = Object.keys(CULTURE_PROVINCE_MAP).some(
    (c) => cultureLower.includes(c)
  );
  if (cultureMatch) {
    // Accept if country is Argentina, empty, or a broad region
    const acceptableCountries = [
      "",
      "argentina",
      "south america",
      "peru|argentina",
    ];
    if (
      acceptableCountries.some((c) => countryLower === c) ||
      countryLower.includes("argentin")
    ) {
      return true;
    }
  }

  return fields.some((f) =>
    argentineIndicators.some((ind) => f.includes(ind))
  );
}

// ─── Geocoding ───────────────────────────────────────────────────────────────

function loadGeoDb(): GeoDb {
  const raw = readFileSync(resolve(DATA_DIR, "province-cultures.json"), "utf-8");
  return JSON.parse(raw) as GeoDb;
}

function geocodeOrigin(
  obj: MetObject,
  geo: GeoDb
): Artifact["origin"] {
  const origin: Artifact["origin"] = {
    geographyType: obj.geographyType || undefined,
  };

  const state = (obj.state || "").trim();
  const city = (obj.city || "").trim();
  const region = (obj.region || "").trim();
  const subregion = (obj.subregion || "").trim();
  const allText = [state, city, region, subregion].join(" ").toLowerCase();

  // 1. Exact province match from state field
  for (const [prov, data] of Object.entries(geo.provinces)) {
    if (state.toLowerCase() === prov.toLowerCase() || allText.includes(prov.toLowerCase())) {
      origin.province = prov;
      origin.lat = data.lat;
      origin.lng = data.lng;
      origin.region = data.region;
      break;
    }
  }

  // 2. Known site match
  if (!origin.province) {
    for (const [site, data] of Object.entries(geo.known_sites)) {
      if (allText.includes(site.toLowerCase())) {
        origin.province = data.province;
        origin.site = site;
        origin.lat = data.lat;
        origin.lng = data.lng;
        origin.region = geo.provinces[data.province]?.region;
        break;
      }
    }
  }

  // 3. Culture → province fallback
  if (!origin.province) {
    const cultureLower = (obj.culture || "").toLowerCase();
    for (const [cultureKey, province] of Object.entries(CULTURE_PROVINCE_MAP)) {
      if (cultureLower.includes(cultureKey)) {
        origin.province = province;
        origin.lat = geo.provinces[province]?.lat;
        origin.lng = geo.provinces[province]?.lng;
        origin.region = geo.provinces[province]?.region;
        break;
      }
    }
  }

  // 4. Region keyword match
  if (!origin.province && !origin.region) {
    for (const [regionName, keywords] of Object.entries(geo.region_keywords)) {
      if (keywords.some((kw) => allText.includes(kw))) {
        origin.region = regionName;
        break;
      }
    }
  }

  // Set locality from city/subregion
  if (city) origin.locality = city;
  else if (subregion) origin.locality = subregion;

  // Fallback: centroid of Argentina
  if (!origin.lat || !origin.lng) {
    origin.lat = -38.42;
    origin.lng = -63.62;
  }

  return origin;
}

// ─── Normalization ───────────────────────────────────────────────────────────

function normalizeMetObject(obj: MetObject, geo: GeoDb): Artifact {
  return {
    id: `met-${obj.objectID}`,
    sourceMuseum: "met",
    sourceId: String(obj.objectID),
    sourceUrl: obj.objectURL || `https://www.metmuseum.org/art/collection/search/${obj.objectID}`,
    title: obj.title || obj.objectName || "Sin título",
    objectType: obj.objectName || obj.classification || "Objeto",
    culture: obj.culture || undefined,
    period: obj.period || undefined,
    dateText: obj.objectDate || undefined,
    dateStart: obj.objectBeginDate || undefined,
    dateEnd: obj.objectEndDate || undefined,
    medium: obj.medium || undefined,
    classification: obj.classification || undefined,
    imageUrl: obj.isPublicDomain ? obj.primaryImage || undefined : undefined,
    thumbnailUrl: obj.isPublicDomain
      ? obj.primaryImageSmall || undefined
      : undefined,
    currentLocation: {
      museum: "The Metropolitan Museum of Art",
      city: "New York",
      country: "Estados Unidos",
      lat: 40.7794,
      lng: -73.9632,
    },
    origin: geocodeOrigin(obj, geo),
    creditLine: obj.creditLine || undefined,
    acquisitionDate: obj.accessionYear || undefined,
    license: obj.isPublicDomain ? "CC0" : "restricted",
  };
}

// ─── Curated Data ────────────────────────────────────────────────────────────

function loadCuratedObjects(): Artifact[] {
  const raw = readFileSync(resolve(DATA_DIR, "curated-objects.json"), "utf-8");
  const objects = JSON.parse(raw) as Array<Record<string, unknown>>;

  return objects.map((obj) => ({
    id: obj.id as string,
    sourceMuseum: obj.sourceMuseum as string,
    sourceId: obj.sourceId as string || obj.id as string,
    sourceUrl: (obj.sourceUrl as string) || "",
    title: obj.title as string,
    objectType: obj.objectType as string,
    culture: obj.culture as string | undefined,
    period: obj.period as string | undefined,
    description: obj.description as string | undefined,
    currentLocation: obj.currentLocation as Artifact["currentLocation"],
    origin: obj.origin as Artifact["origin"],
    license: (obj.license as string) || "curated",
  }));
}

// ─── Main Pipeline ───────────────────────────────────────────────────────────

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  PATRIMONIO DISPERSO — Build Dataset Pipeline");
  console.log("═══════════════════════════════════════════════════\n");

  const geo = loadGeoDb();

  // Step 1: Collect unique object IDs from all search queries
  const allIds = new Set<number>();

  // Text searches
  for (const query of TEXT_QUERIES) {
    const ids = await searchMet(query);
    ids.forEach((id) => allIds.add(id));
  }

  // Culture-specific searches
  for (const query of CULTURE_QUERIES) {
    const ids = await searchMet(query, { artistOrCulture: true });
    ids.forEach((id) => allIds.add(id));
  }

  console.log(`\n📦 Total IDs únicos encontrados: ${allIds.size}`);

  // Step 2: Fetch object details in batches
  const idArray = Array.from(allIds);
  const metObjects: MetObject[] = [];
  let fetched = 0;

  console.log(`\n⬇ Fetcheando detalles de ${idArray.length} objetos...\n`);

  for (let i = 0; i < idArray.length; i += CONCURRENT_FETCHES) {
    const batch = idArray.slice(i, i + CONCURRENT_FETCHES);
    const results = await Promise.all(batch.map(fetchMetObject));

    for (const obj of results) {
      if (obj) metObjects.push(obj);
    }

    fetched += batch.length;
    const pct = Math.round((fetched / idArray.length) * 100);
    process.stdout.write(`\r   Progreso: ${fetched}/${idArray.length} (${pct}%)`);

    if (i + CONCURRENT_FETCHES < idArray.length) {
      await sleep(DELAY_BETWEEN_BATCHES_MS);
    }
  }

  console.log(`\n\n✓ Objetos fetcheados con éxito: ${metObjects.length}`);

  // Step 3: Filter Argentine objects
  const argentineObjects = metObjects.filter(isArgentineObject);
  console.log(`🇦🇷 Objetos con origen argentino: ${argentineObjects.length}`);

  // Step 4: Normalize
  const artifacts = argentineObjects.map((obj) => normalizeMetObject(obj, geo));

  // Step 5: Merge with curated data
  const curated = loadCuratedObjects();
  console.log(`📋 Objetos curados cargados: ${curated.length}`);

  const allArtifacts = [...artifacts, ...curated];

  // Deduplicate by id
  const seen = new Set<string>();
  const deduplicated = allArtifacts.filter((a) => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });

  // Step 6: Stats
  const withProvince = deduplicated.filter(
    (a) => a.origin.province && a.origin.province !== "Desconocido"
  );
  const provinces = new Set(withProvince.map((a) => a.origin.province));
  const museums = new Set(deduplicated.map((a) => a.sourceMuseum));
  const countries = new Set(
    deduplicated.map((a) => a.currentLocation.country)
  );
  const withImage = deduplicated.filter((a) => a.imageUrl || a.thumbnailUrl);
  const cultures = new Set(
    deduplicated.filter((a) => a.culture).map((a) => a.culture)
  );

  // Province distribution
  const provinceDist: Record<string, number> = {};
  for (const a of deduplicated) {
    const prov = a.origin.province || "(sin provincia)";
    provinceDist[prov] = (provinceDist[prov] || 0) + 1;
  }
  const sortedProvinces = Object.entries(provinceDist).sort(
    (a, b) => b[1] - a[1]
  );

  // Museum distribution
  const museumDist: Record<string, number> = {};
  for (const a of deduplicated) {
    const m = a.currentLocation.museum;
    museumDist[m] = (museumDist[m] || 0) + 1;
  }
  const sortedMuseums = Object.entries(museumDist).sort(
    (a, b) => b[1] - a[1]
  );

  console.log("\n═══════════════════════════════════════════════════");
  console.log("  RESULTADOS DEL PIPELINE");
  console.log("═══════════════════════════════════════════════════");
  console.log(`  Total objetos:              ${deduplicated.length}`);
  console.log(`  Con provincia de origen:    ${withProvince.length} (${Math.round((withProvince.length / deduplicated.length) * 100)}%)`);
  console.log(`  Provincias representadas:   ${provinces.size}`);
  console.log(`  Museos fuente:              ${museums.size}`);
  console.log(`  Países donde se encuentran: ${countries.size} → ${Array.from(countries).join(", ")}`);
  console.log(`  Con imagen disponible:      ${withImage.length}`);
  console.log(`  Culturas identificadas:     ${cultures.size}`);
  console.log("───────────────────────────────────────────────────");
  console.log("  DISTRIBUCIÓN POR PROVINCIA:");
  for (const [prov, count] of sortedProvinces) {
    const bar = "█".repeat(Math.min(count, 40));
    console.log(`    ${prov.padEnd(22)} ${String(count).padStart(3)}  ${bar}`);
  }
  console.log("───────────────────────────────────────────────────");
  console.log("  DISTRIBUCIÓN POR MUSEO:");
  for (const [museum, count] of sortedMuseums) {
    const bar = "█".repeat(Math.min(count, 40));
    console.log(`    ${museum.substring(0, 40).padEnd(42)} ${String(count).padStart(3)}  ${bar}`);
  }
  console.log("───────────────────────────────────────────────────");
  console.log("  CULTURAS:");
  console.log(`    ${Array.from(cultures).sort().join(", ")}`);
  console.log("═══════════════════════════════════════════════════\n");

  // Step 7: Write output
  const outputPath = resolve(DATA_DIR, "artifacts.json");
  writeFileSync(
    outputPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        total: deduplicated.length,
        withProvince: withProvince.length,
        provinces: Array.from(provinces).sort(),
        artifacts: deduplicated,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(`✅ Dataset guardado en: ${outputPath}`);
  console.log(`   ${deduplicated.length} artefactos listos para la UI.\n`);
}

main().catch((err) => {
  console.error("❌ Error en el pipeline:", err);
  process.exit(1);
});
