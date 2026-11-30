import React, { useRef, useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Html,
  PerspectiveCamera,
  Environment,
} from "@react-three/drei";
import { useTourStore } from "../store/tourStore";
import { useCubeTextureLoader, useEquirectangularTextureLoader } from "../hooks/useTextureLoader";
import { VRButton } from "three/examples/jsm/Addons.js";
import type { Hotspot, InfoPoint } from "../types/tour";
import * as THREE from "three";

// Componente de panorama usando Environment de drei (para cubemaps)
const PanoramaEnvironment: React.FC<{ textureBasePath: string }> = ({
  textureBasePath,
}) => {
  const {
    cubeTexture: texture,
    isLoading,
    error,
  } = useCubeTextureLoader(textureBasePath);
  const { setLoading } = useTourStore();

  useEffect(() => {
    setLoading(isLoading);
  }, [isLoading, setLoading]);

  if (error) {
    console.error("Error loading panorama texture:", error);
    return null;
  }

  if (!texture || isLoading) {
    return null;
  }

  return (
    <Environment
      background
      map={texture}
      environmentIntensity={1}
      backgroundIntensity={1}
    />
  );
};

// Componente para panoramas equirectangulares (360°)
const EquirectangularPanorama: React.FC<{ imagePath: string }> = ({
  imagePath,
}) => {
  const { texture, isLoading, error } = useEquirectangularTextureLoader(imagePath);
  const { setLoading } = useTourStore();

  useEffect(() => {
    setLoading(isLoading);
  }, [isLoading, setLoading]);

  if (error) {
    console.error("Error loading equirectangular texture:", error);
    return null;
  }

  if (!texture || isLoading) {
    return null;
  }

  return (
    <Environment
      background
      map={texture}
      environmentIntensity={1}
      backgroundIntensity={1}
    />
  );
};

const Hotspots3D: React.FC = () => {
  const {
    currentPanorama,
    navigateToPanorama,
    navigateToGallery,
    showNotification,
    isTransitioning,
  } = useTourStore();

  const handleHotspotClick = async (hotspot: Hotspot) => {
    if (isTransitioning) return;

    // Verificar si el hotspot tiene targetPanorama
    if (!hotspot.targetPanorama || hotspot.targetPanorama === "") {
      showNotification("Vista próximamente disponible.");
      return;
    }

    // Navegar según el tipo de hotspot
    if (hotspot.type === "gallery") {
      await navigateToGallery(hotspot.targetPanorama);
    } else {
      await navigateToPanorama(hotspot.targetPanorama);
    }
  };

  if (!currentPanorama || !currentPanorama.hotspots.length) {
    return null;
  }

  return (
    <>
      {currentPanorama.hotspots.map((hotspot) => (
        <Html
          key={hotspot.id}
          position={hotspot.position}
          center
          distanceFactor={10}
          sprite
          transform
          style={{
            pointerEvents: isTransitioning ? "none" : "auto",
            opacity: isTransitioning ? 0.5 : 1,
          }}
        >
          <div
            className={`hotspot ${
              hotspot.type === "gallery" ? "hotspot--gallery" : ""
            } ${isTransitioning ? "disabled" : ""}`}
            onClick={() => handleHotspotClick(hotspot)}
          >
            <div className="hotspot__tooltip">
              <strong>{hotspot.title}</strong>
              {hotspot.description && <div>{hotspot.description}</div>}
            </div>
          </div>
        </Html>
      ))}
    </>
  );
};

// Componente de puntos informativos
const InfoPoints3D: React.FC = () => {
  const { currentPanorama } = useTourStore();
  const [openInfoPointId, setOpenInfoPointId] = React.useState<string | null>(
    null
  );

  const handleInfoPointClick = (infoPointId: string) => {
    setOpenInfoPointId(openInfoPointId === infoPointId ? null : infoPointId);
  };

  if (!currentPanorama || !currentPanorama.infoPoints?.length) {
    return null;
  }

  return (
    <>
      {currentPanorama.infoPoints.map((infoPoint) => (
        <Html
          key={infoPoint.id}
          position={infoPoint.position}
          center
          distanceFactor={10}
          sprite
          transform
          style={{
            pointerEvents: "auto",
          }}
        >
          <div
            className="infopoint"
            onClick={() => handleInfoPointClick(infoPoint.id)}
          >
            <div className="infopoint__icon">i</div>
            {openInfoPointId === infoPoint.id && (
              <div className="infopoint__card">
                <h3 className="infopoint__card-title">{infoPoint.title}</h3>
                <p className="infopoint__card-content">{infoPoint.content}</p>
              </div>
            )}
          </div>
        </Html>
      ))}
    </>
  );
};

// Componente de controles de cámara
const CameraControls: React.FC = () => {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { focusedHotspotId, currentPanorama } = useTourStore();
  const { camera } = useThree();

  // Enfocar en el hotspot cuando se selecciona
  useEffect(() => {
    if (!focusedHotspotId || !currentPanorama || !controlsRef.current) return;

    const hotspot = currentPanorama.hotspots.find(
      (h) => h.id === focusedHotspotId
    );

    if (!hotspot) return;

    // Calcular la dirección hacia el hotspot
    const targetPosition = new THREE.Vector3(...hotspot.position);
    const cameraPosition = camera.position.clone();
    const direction = cameraPosition.clone().sub(targetPosition).normalize();

    // Calcular los ángulos esféricos
    const theta = Math.atan2(direction.x, direction.z);
    const phi = Math.acos(direction.y);

    // Animar la rotación de la cámara
    const duration = 1000; // 1 segundo
    const startTime = Date.now();
    const startRotation = {
      theta: Math.atan2(camera.position.x, camera.position.z),
      phi: Math.acos(camera.position.y / camera.position.length()),
    };

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function (ease-in-out)
      const eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      // Interpolar ángulos
      const currentTheta =
        startRotation.theta + (theta - startRotation.theta) * eased;
      const currentPhi = startRotation.phi + (phi - startRotation.phi) * eased;

      // Calcular nueva posición de la cámara (en órbita)
      const radius = camera.position.length();
      camera.position.x =
        radius * Math.sin(currentPhi) * Math.sin(currentTheta);
      camera.position.y = radius * Math.cos(currentPhi);
      camera.position.z =
        radius * Math.sin(currentPhi) * Math.cos(currentTheta);

      camera.lookAt(0, 0, 0);
      controlsRef.current?.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }, [focusedHotspotId, currentPanorama, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={false}
      enablePan={false}
      enableDamping={true}
      dampingFactor={0.1}
      rotateSpeed={0.5}
      minDistance={1}
      maxDistance={100}
      minPolarAngle={0}
      maxPolarAngle={Math.PI}
      target={[0, 0, 0.5]}
    />
  );
};

// Componente para detectar presión de tecla F2 en el modo edición
const SpaceKeyHandler: React.FC = () => {
  const { camera, raycaster } = useThree();
  const {
    isEditMode,
    addHotspot,
    addInfoPoint,
    currentPanorama,
    editingMode,
    selectedHotspot,
    selectedInfoPoint,
    repositionHotspot,
    repositionInfoPoint,
  } = useTourStore();
  const mousePosition = useRef({ x: 0, y: 0 });

  const handleMouseMove = (event: MouseEvent) => {
    // Actualizar la posición del mouse
    mousePosition.current = {
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handleKeyPress = (event: KeyboardEvent) => {
    if (!isEditMode || !currentPanorama) return;

    if (event.code === "F2" || event.key === "F2") {
      event.preventDefault(); // Prevenir scroll

      // Normalizar coordenadas del mouse
      const mouse = new THREE.Vector2(
        (mousePosition.current.x / window.innerWidth) * 2 - 1,
        -(mousePosition.current.y / window.innerHeight) * 2 + 1
      );

      // Actualizar raycaster
      raycaster.setFromCamera(mouse, camera);

      // Calcular la dirección del rayo desde la cámara
      const direction = new THREE.Vector3();
      raycaster.ray.direction.normalize();
      direction.copy(raycaster.ray.direction);

      // Escalar la dirección para colocar el punto a una distancia fija
      const distance = 25;
      const position = direction.multiplyScalar(distance);
      const coords: [number, number, number] = [
        position.x,
        position.y,
        position.z,
      ];

      // Si hay un punto seleccionado, F2 lo reubica en lugar de crear uno nuevo
      if (selectedHotspot) {
        repositionHotspot(selectedHotspot.id, coords);
        return;
      }
      if (selectedInfoPoint) {
        repositionInfoPoint(selectedInfoPoint.id, coords);
        return;
      }

      if (editingMode === "hotspot") {
        // Crear nuevo hotspot
        const newHotspot: Hotspot = {
          id: `hotspot_${currentPanorama.id}_${Date.now()}`,
          position: coords,
          targetPanorama: "",
          title: "Nuevo punto de interés",
          description: "",
          type: "360-image",
        };

        // Agregar el hotspot
        addHotspot(newHotspot);

        // Auto-seleccionar el hotspot recién creado
        setTimeout(() => {
          useTourStore.getState().setSelectedHotspot(newHotspot);
        }, 100);
      } else {
        // Crear nuevo infopoint
        const newInfoPoint: InfoPoint = {
          id: `infopoint_${currentPanorama.id}_${Date.now()}`,
          position: coords,
          title: "Nuevo punto informativo",
          content: "Información a mostrar...",
        };

        // Agregar el infopoint
        addInfoPoint(newInfoPoint);

        // Auto-seleccionar el infopoint recién creado
        setTimeout(() => {
          useTourStore.getState().setSelectedInfoPoint(newInfoPoint);
        }, 100);
      }
    }
  };

  useEffect(() => {
    if (!isEditMode) return;

    // Agregar listeners
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("keydown", handleKeyPress);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("keydown", handleKeyPress);
    };
  }, [
    isEditMode,
    currentPanorama,
    camera,
    raycaster,
    selectedHotspot,
    selectedInfoPoint,
    editingMode,
  ]);

  return null;
};

// Componente principal del panorama
export const PanoramaViewer: React.FC = () => {
  const { currentPanorama, isLoading, isEditMode, tourConfig } = useTourStore();
  const vrButtonRef = useRef<HTMLElement | null>(null);

  // Cleanup VR button on unmount
  useEffect(() => {
    return () => {
      if (vrButtonRef.current && vrButtonRef.current.parentNode) {
        vrButtonRef.current.parentNode.removeChild(vrButtonRef.current);
      }
    };
  }, []);

  if (!currentPanorama) {
    return (
      <div className="tour360__loading">
        <div className="tour360__loading-spinner"></div>
        <p>Cargando panorama...</p>
      </div>
    );
  }

  return (
    <div className="tour360__canvas">
      <Canvas
        gl={{
          antialias: true,
          alpha: false,
        }}
        onCreated={({ gl }) => {
          gl.xr.enabled = true;
          const vrButton = VRButton.createButton(gl);
          vrButtonRef.current = vrButton;
          document.body.appendChild(vrButton);
        }}
      >
        {currentPanorama.type === "cubemap" ? (
          <PanoramaEnvironment
            textureBasePath={tourConfig.panoramasPath[currentPanorama.pathIndex]}
          />
        ) : (
          <EquirectangularPanorama
            imagePath={`${tourConfig.panoramasPath[currentPanorama.pathIndex]}panorama.jpg`}
          />
        )}
        {!isLoading && <Hotspots3D />}
        {!isLoading && <InfoPoints3D />}
        {isEditMode && <SpaceKeyHandler />}
        <PerspectiveCamera makeDefault position={[0, 0, 0]} fov={80} />
        <CameraControls />
      </Canvas>

      {isLoading && (
        <div className="tour360__loading">
          <div className="tour360__loading-spinner"></div>
          <p>Cargando panorama...</p>
        </div>
      )}
    </div>
  );
};
