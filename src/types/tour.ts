export type Vec3 = [number, number, number];

export interface GalleryItem {
  id: string;
  fileName: string;
}

export interface GalleryData {
  id: string;
  title: string;
  description: string;
  note: string;
  pathIndex: number;
  images: GalleryItem[];
}

export interface Hotspot {
  id: string;
  position: Vec3; // x, y, z en el espacio 3D (radio ~25)
  targetPanorama: string; // id de panorama o de galería según `type`
  title: string;
  description?: string;
  type: "360-image" | "gallery";
  origin?: string; // "yaw,pitch" de la ficha (lo usa tour:build)
}

export interface InfoPoint {
  id: string;
  position: Vec3;
  title: string;
  content: string;
  origin?: string;
}

export interface PanoramaData {
  id: string;
  title: string;
  description: string;
  pathIndex: number;
  type: "cubemap" | "equirectangular";
  hotspots: Hotspot[];
  infoPoints: InfoPoint[];
}

// ---------------------------------------------------------------------------
// Datos del sitio: marca, contacto, CTA, redes y ficha del lugar
// ---------------------------------------------------------------------------

export interface BrandColors {
  accent?: string; // color principal de marca (hotspots, botones, CTA)
  background?: string;
  text?: string;
}

export interface BrandInfo {
  name: string;
  pageTitle?: string; // título de la pestaña del navegador
  logo?: string; // ruta pública, ej: /brand/logo.png
  favicon?: string;
  colors?: BrandColors;
}

export interface ContactInfo {
  phone?: string;
  whatsapp?: string; // número internacional, solo dígitos: 5491122334455
  whatsappMessage?: string;
  email?: string;
  website?: string;
  address?: string;
}

export interface CallToAction {
  label: string;
  url: string;
}

export type SocialNetwork =
  | "instagram"
  | "facebook"
  | "tiktok"
  | "youtube"
  | "x"
  | "linkedin";

export interface SocialLink {
  network: SocialNetwork;
  url: string;
}

export interface LabelValue {
  label: string;
  value: string;
}

export interface AboutInfo {
  description?: string;
  schedule?: LabelValue[];
  amenities?: string[];
  details?: LabelValue[];
}

export interface SiteInfo {
  brand: BrandInfo;
  contact?: ContactInfo;
  cta?: CallToAction;
  social?: SocialLink[];
  about?: AboutInfo;
}

export interface TourConfig {
  site?: SiteInfo;
  panoramasPath: string[];
  galleriesPath: string[];
  panoramas: PanoramaData[];
  galleries: GalleryData[];
  initialPanorama: string;
}

/**
 * Config vacía de respaldo. La fuente de verdad es
 * `public/data/tour-config.json`, generada con `npm run tour:build`.
 */
export const emptyTourConfig: TourConfig = {
  site: { brand: { name: "Recorrido 360" } },
  initialPanorama: "",
  panoramasPath: [],
  galleriesPath: [],
  panoramas: [],
  galleries: [],
};
