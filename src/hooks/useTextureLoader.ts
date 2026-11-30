import { useEffect, useState } from "react";
import * as THREE from "three";

export const useCubeTextureLoader = (basePath: string) => {
  const [cubeTexture, setCubeTexture] = useState<THREE.CubeTexture | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!basePath) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    const loadCubeTexture = async () => {
      try {
        const loader = new THREE.CubeTextureLoader();

        // Orden estándar para cube map: px, nx, py, ny, pz, nz
        // Mapeo típico para cubemap de 6 imágenes numeradas 0-5:
        const urls = [
          `${basePath}1.jpg`, // x+
          `${basePath}3.jpg`, // x-
          `${basePath}4.jpg`, // y+
          `${basePath}5.jpg`, // y-
          `${basePath}0.jpg`, // z+
          `${basePath}2.jpg`, // z-
        ];

        const loadedTexture = await new Promise<THREE.CubeTexture>(
          (resolve, reject) => {
            loader.load(
              urls,
              (texture) => {
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                texture.flipY = false;
                texture.minFilter = THREE.LinearFilter;
                texture.magFilter = THREE.LinearFilter;
                texture.colorSpace = THREE.SRGBColorSpace;
                resolve(texture);
              },
              (progress) => {
                console.log("Cube texture loading progress:", progress);
              },
              (error) => {
                reject(error);
              }
            );
          }
        );

        if (isMounted) {
          setCubeTexture(loadedTexture);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Error loading cube texture:", err);
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Error cargando cube texture"
          );
          setIsLoading(false);
        }
      }
    };

    loadCubeTexture();

    return () => {
      isMounted = false;
      if (cubeTexture) {
        cubeTexture.dispose();
      }
    };
  }, [basePath]);

  useEffect(() => {
    return () => {
      if (cubeTexture) {
        cubeTexture.dispose();
      }
    };
  }, [cubeTexture]);

  return { cubeTexture, isLoading, error };
};

// Hook para cargar texturas equirectangulares (panorámicas 360)
export const useEquirectangularTextureLoader = (imagePath: string) => {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!imagePath) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    const loadTexture = async () => {
      try {
        const loader = new THREE.TextureLoader();

        const loadedTexture = await new Promise<THREE.Texture>(
          (resolve, reject) => {
            loader.load(
              imagePath,
              (texture) => {
                // Configuración para texturas equirectangulares
                texture.mapping = THREE.EquirectangularReflectionMapping;
                texture.colorSpace = THREE.SRGBColorSpace;
                texture.minFilter = THREE.LinearFilter;
                texture.magFilter = THREE.LinearFilter;
                resolve(texture);
              },
              (progress) => {
                console.log("Equirectangular texture loading progress:", progress);
              },
              (error) => {
                reject(error);
              }
            );
          }
        );

        if (isMounted) {
          setTexture(loadedTexture);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Error loading equirectangular texture:", err);
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Error cargando textura equirectangular"
          );
          setIsLoading(false);
        }
      }
    };

    loadTexture();

    return () => {
      isMounted = false;
      if (texture) {
        texture.dispose();
      }
    };
  }, [imagePath]);

  useEffect(() => {
    return () => {
      if (texture) {
        texture.dispose();
      }
    };
  }, [texture]);

  return { texture, isLoading, error };
};
