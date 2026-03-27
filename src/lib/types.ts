export interface Artifact {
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

export interface ArtifactsData {
  generatedAt: string;
  total: number;
  withProvince: number;
  provinces: string[];
  artifacts: Artifact[];
}

export interface MuseumGroup {
  museum: string;
  city: string;
  country: string;
  lat: number;
  lng: number;
  count: number;
  artifacts: Artifact[];
}

export interface ProvinceGroup {
  province: string;
  count: number;
  artifacts: Artifact[];
}

export interface Filters {
  museum: string | null;
  province: string | null;
  objectType: string | null;
}
