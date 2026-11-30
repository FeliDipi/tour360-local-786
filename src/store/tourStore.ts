import { create } from "zustand";
import type {
  PanoramaData,
  Hotspot,
  TourConfig,
  InfoPoint,
  GalleryData,
  Vec3,
} from "../types/tour";
import { emptyTourConfig } from "../types/tour";

/**
 * Antepone el `base` de Vite a las rutas públicas absolutas ("/textures/…"),
 * para que el tour funcione también publicado en un subdirectorio (ej: GitHub Pages).
 * Con base "/" (dev, Docker) no cambia nada.
 */
const withBase = <T extends string | undefined>(path: T): T =>
  (path && path.startsWith("/") && !path.startsWith("//")
    ? `${import.meta.env.BASE_URL}${path.slice(1)}`
    : path) as T;

const TOUR_CONFIG_URL = withBase("/data/tour-config.json");

/** Completa los campos opcionales para que el resto de la app no tenga que chequearlos. */
const normalizeConfig = (raw: Partial<TourConfig>): TourConfig => ({
  ...emptyTourConfig,
  ...raw,
  site: {
    ...emptyTourConfig.site,
    ...raw.site,
    brand: {
      ...emptyTourConfig.site!.brand,
      ...raw.site?.brand,
      logo: withBase(raw.site?.brand?.logo),
      favicon: withBase(raw.site?.brand?.favicon),
    },
  },
  panoramasPath: (raw.panoramasPath ?? []).map(withBase),
  galleriesPath: (raw.galleriesPath ?? []).map(withBase),
  galleries: raw.galleries ?? [],
  panoramas: (raw.panoramas ?? []).map((p) => ({
    ...p,
    hotspots: p.hotspots ?? [],
    infoPoints: p.infoPoints ?? [],
  })),
});

const fetchTourConfig = async (): Promise<TourConfig> => {
  const response = await fetch(TOUR_CONFIG_URL, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(
      `No se encontró ${TOUR_CONFIG_URL} (HTTP ${response.status}). Corré "npm run tour:build".`
    );
  }
  return normalizeConfig(await response.json());
};

interface TourState {
  currentPanorama: PanoramaData | null;
  currentGallery: GalleryData | null;
  previousPanoramaId: string | null;
  isLoading: boolean;
  isTransitioning: boolean;
  error: string | null;
  isEditMode: boolean;
  selectedHotspot: Hotspot | null;
  tourConfig: TourConfig;
  focusedHotspotId: string | null;
  editingMode: "hotspot" | "infopoint";
  selectedInfoPoint: InfoPoint | null;
  notificationMessage: string | null;
  isNotificationVisible: boolean;
  isInfoPanelOpen: boolean;

  // Actions
  setCurrentPanorama: (panoramaId: string) => void;
  setLoading: (loading: boolean) => void;
  setTransitioning: (transitioning: boolean) => void;
  setError: (error: string | null) => void;
  initializeTour: () => Promise<void>;
  navigateToPanorama: (panoramaId: string) => Promise<void>;
  navigateToGallery: (galleryId: string) => Promise<void>;
  navigateBackToPanorama: () => void;
  focusOnHotspot: (hotspotId: string | null) => void;
  showNotification: (message: string) => void;
  hideNotification: () => void;
  setInfoPanelOpen: (open: boolean) => void;

  // Edit mode actions
  setEditMode: (enabled: boolean) => void;
  setEditingMode: (mode: "hotspot" | "infopoint") => void;
  setSelectedHotspot: (hotspot: Hotspot | null) => void;
  setSelectedInfoPoint: (infoPoint: InfoPoint | null) => void;
  addHotspot: (hotspot: Hotspot) => void;
  addInfoPoint: (infoPoint: InfoPoint) => void;
  updateHotspot: (hotspotId: string, updatedHotspot: Hotspot) => void;
  updateInfoPoint: (infoPointId: string, updatedInfoPoint: InfoPoint) => void;
  repositionHotspot: (hotspotId: string, position: Vec3) => void;
  repositionInfoPoint: (infoPointId: string, position: Vec3) => void;
  updatePanorama: (
    panoramaId: string,
    title: string,
    description: string
  ) => void;
  deleteHotspot: (hotspotId: string) => void;
  deleteInfoPoint: (infoPointId: string) => void;
  getAllPanorama: () => PanoramaData[];
  selectPanoramaForEdit: (panoramaId: string) => void;
  exportTourConfig: () => TourConfig;
}

export const useTourStore = create<TourState>((set, get) => {
  /**
   * Aplica `fn` al panorama `panoramaId` (por defecto el actual) y
   * mantiene `currentPanorama` sincronizado con `tourConfig`.
   */
  const updatePanoramaById = (
    fn: (p: PanoramaData) => PanoramaData,
    panoramaId?: string
  ) => {
    const { currentPanorama, tourConfig } = get();
    const id = panoramaId ?? currentPanorama?.id;
    if (!id) return;

    const panoramas = tourConfig.panoramas.map((p) => (p.id === id ? fn(p) : p));
    const updatedCurrent =
      panoramas.find((p) => p.id === currentPanorama?.id) ?? currentPanorama;

    set({
      tourConfig: { ...tourConfig, panoramas },
      currentPanorama: updatedCurrent,
    });
  };

  return {
    currentPanorama: null,
    currentGallery: null,
    previousPanoramaId: null,
    isLoading: true,
    isTransitioning: false,
    error: null,
    isEditMode: import.meta.env.VITE_MODE === "development",
    selectedHotspot: null,
    tourConfig: normalizeConfig(emptyTourConfig),
    focusedHotspotId: null,
    editingMode: "hotspot",
    selectedInfoPoint: null,
    notificationMessage: null,
    isNotificationVisible: false,
    isInfoPanelOpen: false,

    setCurrentPanorama: (panoramaId) => {
      const panorama = get().tourConfig.panoramas.find(
        (p) => p.id === panoramaId
      );
      if (panorama) {
        set({
          currentPanorama: panorama,
          focusedHotspotId: null,
          selectedHotspot: null,
          selectedInfoPoint: null,
        });
      }
    },

    setLoading: (loading) => set({ isLoading: loading }),
    setTransitioning: (transitioning) => set({ isTransitioning: transitioning }),
    setError: (error) => set({ error }),
    focusOnHotspot: (hotspotId) => set({ focusedHotspotId: hotspotId }),

    initializeTour: async () => {
      try {
        const tourConfig = await fetchTourConfig();
        const initialPanorama =
          tourConfig.panoramas.find(
            (p) => p.id === tourConfig.initialPanorama
          ) ?? tourConfig.panoramas[0];

        if (!initialPanorama) {
          set({
            tourConfig,
            error: "El recorrido no tiene esferas configuradas.",
            isLoading: false,
          });
          return;
        }

        set({
          tourConfig,
          currentPanorama: initialPanorama,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        console.error("Error cargando la configuración del tour:", error);
        set({
          error:
            error instanceof Error
              ? error.message
              : "No se pudo cargar la configuración del recorrido",
          isLoading: false,
        });
      }
    },

    navigateToPanorama: async (panoramaId) => {
      const { setTransitioning, setCurrentPanorama, setError, tourConfig } =
        get();

      try {
        setTransitioning(true);
        setError(null);

        await new Promise((resolve) => setTimeout(resolve, 300));

        if (!tourConfig.panoramas.some((p) => p.id === panoramaId)) {
          throw new Error(`Panorama con ID ${panoramaId} no encontrado`);
        }

        set({ currentGallery: null });
        setCurrentPanorama(panoramaId);
      } catch (error) {
        console.error("Error navegando al panorama:", error);
        setError(error instanceof Error ? error.message : "Error desconocido");
      } finally {
        setTransitioning(false);
      }
    },

    navigateToGallery: async (galleryId) => {
      const { setTransitioning, setError, tourConfig, currentPanorama } = get();

      try {
        setTransitioning(true);
        setError(null);

        await new Promise((resolve) => setTimeout(resolve, 300));

        const targetGallery = tourConfig.galleries.find(
          (g) => g.id === galleryId
        );

        if (!targetGallery) {
          throw new Error(`Galería con ID ${galleryId} no encontrada`);
        }

        set({
          currentGallery: targetGallery,
          previousPanoramaId: currentPanorama?.id || null,
        });
      } catch (error) {
        console.error("Error navegando a la galería:", error);
        setError(error instanceof Error ? error.message : "Error desconocido");
      } finally {
        setTransitioning(false);
      }
    },

    navigateBackToPanorama: () => {
      const { previousPanoramaId, navigateToPanorama } = get();

      if (previousPanoramaId) {
        set({ currentGallery: null, previousPanoramaId: null });
        navigateToPanorama(previousPanoramaId);
      }
    },

    showNotification: (message) => {
      set({ notificationMessage: message, isNotificationVisible: true });
    },

    hideNotification: () => {
      set({ isNotificationVisible: false });
      // Se limpia el mensaje después de la animación de salida
      setTimeout(() => set({ notificationMessage: null }), 300);
    },

    setInfoPanelOpen: (open) => set({ isInfoPanelOpen: open }),

    // Edit mode actions
    setEditMode: (enabled) => set({ isEditMode: enabled }),
    setEditingMode: (mode) => set({ editingMode: mode }),
    setSelectedHotspot: (hotspot) => set({ selectedHotspot: hotspot }),
    setSelectedInfoPoint: (infoPoint) => set({ selectedInfoPoint: infoPoint }),

    addHotspot: (hotspot) =>
      updatePanoramaById((p) => ({ ...p, hotspots: [...p.hotspots, hotspot] })),

    updateHotspot: (hotspotId, updatedHotspot) =>
      updatePanoramaById((p) => ({
        ...p,
        hotspots: p.hotspots.map((h) =>
          h.id === hotspotId ? updatedHotspot : h
        ),
      })),

    repositionHotspot: (hotspotId, position) => {
      updatePanoramaById((p) => ({
        ...p,
        hotspots: p.hotspots.map((h) =>
          h.id === hotspotId ? { ...h, position } : h
        ),
      }));
      const selected = get().selectedHotspot;
      if (selected?.id === hotspotId) {
        set({ selectedHotspot: { ...selected, position } });
      }
    },

    deleteHotspot: (hotspotId) =>
      updatePanoramaById((p) => ({
        ...p,
        hotspots: p.hotspots.filter((h) => h.id !== hotspotId),
      })),

    addInfoPoint: (infoPoint) =>
      updatePanoramaById((p) => ({
        ...p,
        infoPoints: [...p.infoPoints, infoPoint],
      })),

    updateInfoPoint: (infoPointId, updatedInfoPoint) =>
      updatePanoramaById((p) => ({
        ...p,
        infoPoints: p.infoPoints.map((i) =>
          i.id === infoPointId ? updatedInfoPoint : i
        ),
      })),

    repositionInfoPoint: (infoPointId, position) => {
      updatePanoramaById((p) => ({
        ...p,
        infoPoints: p.infoPoints.map((i) =>
          i.id === infoPointId ? { ...i, position } : i
        ),
      }));
      const selected = get().selectedInfoPoint;
      if (selected?.id === infoPointId) {
        set({ selectedInfoPoint: { ...selected, position } });
      }
    },

    deleteInfoPoint: (infoPointId) =>
      updatePanoramaById((p) => ({
        ...p,
        infoPoints: p.infoPoints.filter((i) => i.id !== infoPointId),
      })),

    updatePanorama: (panoramaId, title, description) =>
      updatePanoramaById((p) => ({ ...p, title, description }), panoramaId),

    getAllPanorama: () => get().tourConfig.panoramas,

    selectPanoramaForEdit: (panoramaId) => {
      const { setCurrentPanorama, setSelectedHotspot, setSelectedInfoPoint } =
        get();
      setSelectedHotspot(null);
      setSelectedInfoPoint(null);
      setCurrentPanorama(panoramaId);
    },

    // Devuelve la config completa (antes solo devolvía `panoramas`)
    exportTourConfig: () => get().tourConfig,
  };
});
