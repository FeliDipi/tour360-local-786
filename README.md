# Plantilla de recorrido virtual 360º

Plantilla para armar recorridos 360 (hoteles, salones, locales, inmuebles) con
React, Three.js y React Three Fiber. Cada recorrido se arma a partir de una carpeta
de contenido, sin tocar el código.

## Qué incluye

- **Esferas 360**: equirectangulares (`panorama.jpg`) o cubemap (`0.jpg`…`5.jpg`)
- **Hotspots**: navegan entre esferas o abren una **galería de fotos**
- **InfoPoints**: íconos "i" con texto, sin salir de la esfera
- **Marca**: nombre, logo, favicon, título de la pestaña y colores
- **Contacto y CTA**: WhatsApp con mensaje inicial, teléfono, email, web,
  dirección y un botón principal (ej: "Reservar")
- **Redes sociales** y **ficha del lugar**: descripción, horarios, servicios y datos destacados
- **Editor visual** (modo desarrollo) para ubicar los puntos con el mouse y F2
- Modo VR (WebXR) y diseño responsive

## Flujo para un recorrido nuevo

```bash
git checkout template
git checkout -b <cliente>        # una rama por recorrido
npm install
```

1. **Contenido**: completá `contenido/` siguiendo [contenido/LEEME.md](contenido/LEEME.md),
   con la ficha, las esferas, las galerías y la marca.
2. **Armado**: `npm run tour:build` valida todo, copia las imágenes a `public/` y genera
   `public/data/tour-config.json`. Con `npm run tour:check` solo se valida.
3. **Ajuste fino**: con `VITE_MODE=development` en `.env`, corré `npm run dev`, ubicá los
   puntos con **F2** y tocá **Guardar en el proyecto**.
4. **Publicación**: `npm run build`, o con Docker: `./build_provision.sh <cliente> [destino-rsync]`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run tour:check` | Valida `contenido/ficha.json` y las imágenes, sin escribir nada |
| `npm run tour:build` | Arma `public/` y `public/data/tour-config.json` desde `contenido/` |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve el build de producción |
| `npm run lint` | ESLint |

## Estructura

```
contenido/                  Entrega del cliente (las imágenes no se versionan)
  ficha.json                Textos, datos del lugar y conexiones
  LEEME.md                  Checklist y formato de la entrega
scripts/build-tour.mjs      Arma public/ a partir de contenido/
public/
  data/tour-config.json     Config generada (la lee la app)
  textures/<id>/            Esferas
  galleries/<id>/           Galerías
  brand/                    Logo y favicon
src/
  types/tour.ts             Modelo de datos (TourConfig, SiteInfo, …)
  store/tourStore.ts        Estado (zustand) y carga de la config
  components/               Visor, selectores, galería, editor, panel de info
  utils/applyBranding.ts    Título, favicon y colores en runtime
```

## Modo editor

Se activa con `VITE_MODE=development` (ver `.env.example`):

- **F2** sin selección crea un hotspot o un infoPoint donde apunta el mouse,
  según el modo elegido en el panel.
- **F2** con un punto seleccionado lo **reubica**.
- **Guardar en el proyecto** escribe `public/data/tour-config.json`. Solo
  funciona con `npm run dev`.
- **Descargar JSON** baja la config completa.

## Docker

El `Dockerfile` compila con Node 22 y sirve `dist/` con nginx (con fallback para SPA).
`build_provision.sh <nombre> [destino]` compila en Docker y sube el resultado por rsync.
