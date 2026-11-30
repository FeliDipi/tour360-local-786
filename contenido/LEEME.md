# Entrega de contenido para un recorrido 360

Esta carpeta es todo lo que hace falta para armar un recorrido nuevo. Completás
la ficha, sumás las imágenes y corrés `npm run tour:build`.

```
contenido/
├── ficha.json            ← textos, datos del lugar y conexiones entre esferas
├── marca/                ← logo y favicon
├── esferas/<carpeta>/    ← una carpeta por esfera 360
└── galerias/<carpeta>/   ← una carpeta por galería de fotos
```

> Las imágenes de `marca/`, `esferas/` y `galerias/` **no se suben a git**. Lo que
> se versiona y se publica es la copia que genera el script en `public/`.

---

## ✅ Checklist de lo que hay que enviar

**Marca**
- [ ] Nombre del lugar
- [ ] Logo (PNG con fondo transparente o SVG)
- [ ] Favicon (opcional, cuadrado; si no hay, se usa el logo)
- [ ] Color principal de la marca (hex, ej: `#e4572e`). Opcional: color de fondo y de texto.

**Esferas 360** (una por cada espacio)
- [ ] La imagen 360 (ver formatos abajo)
- [ ] Título corto (ej: "Lobby", "Habitación Doble")
- [ ] Descripción de 1 a 3 líneas
- [ ] Con qué otras esferas se conecta (ej: "desde el Lobby se va al Restaurante y al Pasillo")
- [ ] Cuál es la esfera inicial

**Galerías** (opcional)
- [ ] Fotos en JPG, PNG o WEBP
- [ ] Título, descripción y una nota corta (ej: "Imágenes ilustrativas")
- [ ] Desde qué esfera se abre cada galería

**Contacto y CTA**
- [ ] Teléfono, WhatsApp (con código de país), email, sitio web y dirección
- [ ] Mensaje inicial de WhatsApp (opcional)
- [ ] Botón principal: texto y link (ej: "Reservar" → link de reservas)

**Redes sociales**
- [ ] Links de Instagram, Facebook, TikTok, YouTube, X o LinkedIn

**Ficha del lugar**
- [ ] Texto de presentación
- [ ] Horarios (ej: "Lunes a viernes" → "08:00 – 22:00")
- [ ] Servicios o amenities (WiFi, estacionamiento, etc.)
- [ ] Datos destacados (capacidad, check-in, superficie, etc.)

---

## Formato de las esferas

Cada esfera va en su propia carpeta dentro de `esferas/`. Se aceptan dos formatos:

| Formato | Archivos | Origen típico |
|---|---|---|
| **Equirectangular** | `panorama.jpg` (o una única `.jpg` con cualquier nombre), relación 2:1, ideal 6000×3000 o más | Cámaras 360 (Insta360, Ricoh Theta, GoPro MAX), Google Street View |
| **Cubemap** | `0.jpg` … `5.jpg`, 6 caras cuadradas | Exportación de software de tours y renders |

Solo se aceptan imágenes **JPG**. Si vienen en PNG, WEBP o HEIC, hay que convertirlas.

---

## La ficha (`ficha.json`)

El `ficha.json` de esta carpeta es un ejemplo completo: es la demo de la plantilla.
Estos son los campos:

```jsonc
{
  "site": {
    "brand": {
      "name": "Nombre del Lugar",
      "pageTitle": "Nombre · Recorrido 360",  // título de la pestaña
      "logo": "logo.png",                      // archivo dentro de marca/
      "favicon": "favicon.png",
      "colors": { "accent": "#e4572e", "background": "#111418", "text": "#ffffff" }
    },
    "contact": {
      "phone": "+57 300 000 0000",
      "whatsapp": "573000000000",              // solo dígitos, con código de país
      "whatsappMessage": "Hola! Vi el recorrido 360…",
      "email": "info@lugar.com",
      "website": "https://lugar.com",
      "address": "Calle 1 # 2-3, Ciudad"
    },
    "cta": { "label": "Reservar", "url": "https://lugar.com/reservas" },
    "social": [{ "network": "instagram", "url": "https://instagram.com/lugar" }],
    "about": {
      "description": "Texto de presentación…",
      "details":  [{ "label": "Capacidad", "value": "120 personas" }],
      "schedule": [{ "label": "Lunes a viernes", "value": "08:00 – 22:00" }],
      "amenities": ["WiFi", "Estacionamiento"]
    }
  },

  "initialPanorama": "lobby",                  // id de la esfera inicial

  "panoramas": [
    {
      "id": "lobby",                           // letras, números, "-" o "_"
      "title": "Lobby",
      "description": "Recepción y sala de estar.",
      "folder": "lobby",                       // carpeta en esferas/ (por defecto = id)
      "connections": [                         // flechas a otras esferas
        { "to": "restaurante", "title": "Restaurante", "yaw": 90, "pitch": -5 }
      ],
      "galleries": [                           // botones que abren galerías
        { "to": "fotos-lobby", "title": "Ver fotos", "yaw": -45 }
      ],
      "infoPoints": [                          // íconos "i" con texto
        { "title": "Recepción 24 h", "content": "Atención todo el día.", "yaw": 0, "pitch": 10 }
      ]
    }
  ],

  "galleries": [
    { "id": "fotos-lobby", "title": "Lobby", "description": "…", "note": "…", "folder": "fotos-lobby" }
  ]
}
```

Todos los bloques de `site` son opcionales. Lo que no se complete no aparece en el recorrido.

### Ubicar los puntos (`yaw` / `pitch`)

- `yaw`: grados horizontales respecto de la vista inicial. `0` = al frente,
  `90` = a la derecha, `-90` = a la izquierda, `180` = atrás.
- `pitch`: grados verticales. `0` = horizonte, positivo = arriba, negativo = abajo.
- **Son opcionales.** Si no se ponen, el script reparte los puntos alrededor y
  después se ajustan a ojo con el editor (ver abajo).

---

## Armar el recorrido

```bash
npm run tour:check   # solo valida la ficha y las imágenes, no escribe nada
npm run tour:build   # copia las imágenes a public/ y genera public/data/tour-config.json
```

Si hay errores (ids repetidos, conexiones a esferas que no existen, imágenes que
faltan o formatos no soportados), los muestra todos juntos y no escribe nada.

## Ajustar la posición de los puntos con el editor

1. Creá un `.env` con `VITE_MODE=development` y corré `npm run dev`.
2. En el panel del editor, abrí la pestaña **Hotspots** o **InfoPoints** y elegí un punto.
3. Apuntá con el mouse a donde tiene que ir y presioná **F2**: el punto se mueve ahí.
4. Tocá **Guardar** en el formulario y, al terminar, **Guardar en el proyecto**.
   Eso escribe `public/data/tour-config.json`.

**Quién manda en cada cosa:** la ficha manda en los textos, los datos y las conexiones.
El editor manda en las posiciones. Si volvés a correr `tour:build`, se conservan las
posiciones ajustadas en el editor, salvo que hayas cambiado el `yaw`/`pitch` de ese
punto en la ficha. Los puntos creados a mano en el editor (F2 sin selección) también
se conservan.
