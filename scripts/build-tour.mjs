#!/usr/bin/env node
/**
 * Arma el recorrido a partir de la carpeta de entrega `contenido/`.
 *
 *   npm run tour:build            → valida, copia imágenes y escribe public/data/tour-config.json
 *   npm run tour:check            → solo valida (no copia ni escribe nada)
 *   node scripts/build-tour.mjs --ficha otra/ficha.json
 *
 * Ver contenido/LEEME.md para el formato de la ficha.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const CHECK_ONLY = args.includes("--check");
const fichaArgIdx = args.indexOf("--ficha");
const FICHA = path.resolve(
  ROOT,
  fichaArgIdx >= 0 ? args[fichaArgIdx + 1] : "contenido/ficha.json"
);
const CONTENT_DIR = path.dirname(FICHA);

const SRC = {
  brand: path.join(CONTENT_DIR, "marca"),
  spheres: path.join(CONTENT_DIR, "esferas"),
  galleries: path.join(CONTENT_DIR, "galerias"),
};
const OUT = {
  brand: path.join(ROOT, "public/brand"),
  spheres: path.join(ROOT, "public/textures"),
  galleries: path.join(ROOT, "public/galleries"),
  config: path.join(ROOT, "public/data/tour-config.json"),
};

const RADIUS = 25; // misma distancia que usa el editor (F2)
const CUBE_FACES = ["0", "1", "2", "3", "4", "5"];
const GALLERY_EXT = /\.(jpe?g|png|webp)$/i;
const ID_RE = /^[a-z0-9][a-z0-9_-]*$/i;

const errors = [];
const warnings = [];
const err = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const isDir = (p) => fs.existsSync(p) && fs.statSync(p).isDirectory();
const listFiles = (dir) =>
  isDir(dir)
    ? fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isFile())
    : [];
const naturalSort = (a, b) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
const round = (n) => Math.round(n * 1000) / 1000;

/** yaw: grados desde la vista inicial (+ derecha). pitch: grados (+ arriba). */
const toPosition = (yaw, pitch = 0) => {
  const y = (yaw * Math.PI) / 180;
  const p = (pitch * Math.PI) / 180;
  return [
    round(-RADIUS * Math.sin(y) * Math.cos(p)),
    round(RADIUS * Math.sin(p)),
    round(RADIUS * Math.cos(y) * Math.cos(p)),
  ];
};

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch (e) {
    return { __error: e.message };
  }
};

/** Reemplaza el contenido de `dest` por los archivos indicados de `srcDir`. */
const copyInto = (srcDir, files, destDir, rename = (f) => f) => {
  if (CHECK_ONLY) return;
  fs.rmSync(destDir, { recursive: true, force: true });
  fs.mkdirSync(destDir, { recursive: true });
  for (const f of files) {
    fs.copyFileSync(path.join(srcDir, f), path.join(destDir, rename(f)));
  }
};

// ---------------------------------------------------------------------------
// Detección de esferas
// ---------------------------------------------------------------------------
/** Devuelve { type, files, rename } o null si la carpeta no sirve. */
const detectSphere = (dir) => {
  const files = listFiles(dir);
  const byBase = new Map(
    files.map((f) => [path.parse(f).name.toLowerCase(), f])
  );

  // Cubemap: 0..5.jpg
  if (CUBE_FACES.every((n) => byBase.has(n))) {
    const faces = CUBE_FACES.map((n) => byBase.get(n));
    const bad = faces.filter((f) => !/\.jpe?g$/i.test(f));
    if (bad.length) return { error: `las caras deben ser JPG (${bad.join(", ")})` };
    return { type: "cubemap", files: faces, rename: (f) => `${path.parse(f).name}.jpg` };
  }

  // Equirectangular: panorama.jpg o una única imagen JPG
  const jpgs = files.filter((f) => /\.jpe?g$/i.test(f));
  const pano = byBase.get("panorama");
  if (pano && /\.jpe?g$/i.test(pano)) {
    return { type: "equirectangular", files: [pano], rename: () => "panorama.jpg" };
  }
  if (jpgs.length === 1) {
    return { type: "equirectangular", files: jpgs, rename: () => "panorama.jpg" };
  }

  const others = files.filter((f) => /\.(png|webp|heic|tiff?)$/i.test(f));
  if (others.length) return { error: `formato no soportado (${others.join(", ")}): convertir a JPG` };
  if (!files.length) return null;
  return {
    error: `no se reconoce el formato. Usar "panorama.jpg" (equirectangular) o "0.jpg"…"5.jpg" (cubemap). Archivos: ${files.join(", ")}`,
  };
};

// ---------------------------------------------------------------------------
// Proceso principal
// ---------------------------------------------------------------------------
if (!fs.existsSync(FICHA)) {
  console.error(`✖ No existe la ficha: ${path.relative(ROOT, FICHA)}`);
  process.exit(1);
}

const ficha = readJson(FICHA);
if (ficha.__error) {
  console.error(`✖ ${path.relative(ROOT, FICHA)} no es un JSON válido: ${ficha.__error}`);
  process.exit(1);
}

const previous = fs.existsSync(OUT.config) ? readJson(OUT.config) : {};
const previousPoints = new Map(); // id → { position, origin }
const previousEditorPoints = new Map(); // puntos creados a mano en el editor
for (const p of previous.panoramas ?? []) {
  for (const h of p.hotspots ?? []) {
    previousPoints.set(h.id, { position: h.position, origin: h.origin });
    if (!h.id.startsWith("hs_")) {
      previousEditorPoints.set(p.id, [...(previousEditorPoints.get(p.id) ?? []), { kind: "hotspot", data: h }]);
    }
  }
  for (const i of p.infoPoints ?? []) {
    previousPoints.set(i.id, { position: i.position, origin: i.origin });
    if (!i.id.startsWith("ip_")) {
      previousEditorPoints.set(p.id, [...(previousEditorPoints.get(p.id) ?? []), { kind: "info", data: i }]);
    }
  }
}

const panoramasIn = Array.isArray(ficha.panoramas) ? ficha.panoramas : [];
const galleriesIn = Array.isArray(ficha.galleries) ? ficha.galleries : [];

if (!panoramasIn.length) err("La ficha no tiene ninguna esfera en \"panoramas\".");

// --- ids ---------------------------------------------------------------------
const checkIds = (items, label) => {
  const seen = new Set();
  items.forEach((item, idx) => {
    if (!item.id) return err(`${label} #${idx + 1}: falta "id".`);
    if (!ID_RE.test(item.id))
      err(`${label} "${item.id}": el id solo puede tener letras, números, "-" y "_".`);
    if (seen.has(item.id)) err(`${label} "${item.id}": id duplicado.`);
    seen.add(item.id);
    if (!item.title) warn(`${label} "${item.id}": no tiene "title".`);
  });
  return seen;
};
const panoramaIds = checkIds(panoramasIn, "Esfera");
const galleryIds = checkIds(galleriesIn, "Galería");

const initialPanorama = ficha.initialPanorama ?? panoramasIn[0]?.id;
if (initialPanorama && !panoramaIds.has(initialPanorama)) {
  err(`"initialPanorama" apunta a "${initialPanorama}", que no existe.`);
}

// --- marca -------------------------------------------------------------------
const site = structuredClone(ficha.site ?? {});
if (!site.brand?.name) {
  warn('Falta "site.brand.name" (nombre del lugar).');
  site.brand = { ...site.brand, name: site.brand?.name ?? "Recorrido 360" };
}

const resolveBrandAsset = (key) => {
  const value = site.brand[key];
  if (!value || /^(https?:)?\//.test(value)) return; // ruta pública o URL: se deja igual
  const src = path.join(SRC.brand, value);
  const dest = path.join(OUT.brand, value);
  if (fs.existsSync(src)) {
    if (!CHECK_ONLY) {
      fs.mkdirSync(OUT.brand, { recursive: true });
      fs.copyFileSync(src, dest);
    }
  } else if (fs.existsSync(dest)) {
    warn(`Marca: no está contenido/marca/${value}, se usa el que ya existe en public/brand/.`);
  } else {
    err(`Marca: no se encontró el archivo "${value}" en contenido/marca/.`);
  }
  site.brand[key] = `/brand/${value}`;
};
resolveBrandAsset("logo");
resolveBrandAsset("favicon");

if (site.contact?.whatsapp && !/^\+?\d[\d\s-]{6,}$/.test(site.contact.whatsapp)) {
  warn(`Contacto: el WhatsApp "${site.contact.whatsapp}" debería ser un número internacional (ej: 5491122334455).`);
}
for (const s of site.social ?? []) {
  if (!["instagram", "facebook", "tiktok", "youtube", "x", "linkedin"].includes(s.network)) {
    err(`Redes: "${s.network}" no es una red soportada (instagram, facebook, tiktok, youtube, x, linkedin).`);
  }
}
if (site.cta && (!site.cta.label || !site.cta.url)) {
  err('CTA: "site.cta" necesita "label" y "url".');
}

// --- galerías ----------------------------------------------------------------
const galleriesOut = galleriesIn.map((g, pathIndex) => {
  const folder = g.folder ?? g.id;
  const srcDir = path.join(SRC.galleries, folder);
  const destDir = path.join(OUT.galleries, g.id);
  let images = listFiles(srcDir).filter((f) => GALLERY_EXT.test(f)).sort(naturalSort);

  if (images.length) {
    copyInto(srcDir, images, destDir);
  } else {
    images = listFiles(destDir).filter((f) => GALLERY_EXT.test(f)).sort(naturalSort);
    if (images.length) {
      warn(`Galería "${g.id}": no hay imágenes en contenido/galerias/${folder}/, se usan las de public/galleries/${g.id}/.`);
    } else {
      err(`Galería "${g.id}": no hay imágenes en contenido/galerias/${folder}/.`);
    }
  }

  return {
    id: g.id,
    title: g.title ?? g.id,
    description: g.description ?? "",
    note: g.note ?? "",
    pathIndex,
    images: images.map((fileName, i) => ({ id: String(i), fileName })),
  };
});

// --- esferas -----------------------------------------------------------------
const titleOf = (id, list) => list.find((x) => x.id === id)?.title ?? id;

const panoramasOut = panoramasIn.map((p, pathIndex) => {
  const folder = p.folder ?? p.id;
  const srcDir = path.join(SRC.spheres, folder);
  const destDir = path.join(OUT.spheres, p.id);

  // Imágenes
  let sphere = detectSphere(srcDir);
  if (sphere?.error) {
    err(`Esfera "${p.id}" (contenido/esferas/${folder}/): ${sphere.error}`);
  } else if (sphere) {
    copyInto(srcDir, sphere.files, destDir, sphere.rename);
  } else {
    sphere = detectSphere(destDir);
    if (sphere && !sphere.error) {
      warn(`Esfera "${p.id}": no hay imágenes en contenido/esferas/${folder}/, se usan las de public/textures/${p.id}/.`);
    } else {
      err(`Esfera "${p.id}": no hay imágenes en contenido/esferas/${folder}/.`);
    }
  }

  // Puntos sin yaw/pitch ni posición previa: se reparten sobre el horizonte
  const pending = [];
  /**
   * Prioridad de la posición:
   *  1. yaw/pitch de la ficha, salvo que no hayan cambiado desde el último
   *     armado y el punto se haya movido en el editor (se respeta el editor).
   *  2. posición guardada en el tour-config.json anterior.
   *  3. reparto automático sobre el horizonte.
   * Devuelve { position, origin } (origin = "yaw,pitch" usados, para comparar).
   */
  const place = (id, yaw, pitch, defaultPitch) => {
    const prev = previousPoints.get(id);
    if (typeof yaw === "number") {
      const origin = `${yaw},${pitch ?? 0}`;
      if (prev?.origin === origin) return { position: prev.position, origin };
      return { position: toPosition(yaw, pitch ?? 0), origin };
    }
    if (prev) return { position: prev.position };
    const slot = { id, defaultPitch, position: [0, 0, RADIUS] };
    pending.push(slot);
    return { position: slot.position };
  };

  const usedIds = new Set();
  const uniqueId = (base) => {
    let id = base;
    for (let n = 2; usedIds.has(id); n++) id = `${base}_${n}`;
    usedIds.add(id);
    return id;
  };

  const hotspots = [];
  for (const c of p.connections ?? []) {
    if (!panoramaIds.has(c.to)) {
      err(`Esfera "${p.id}": la conexión apunta a "${c.to}", que no existe en "panoramas".`);
      continue;
    }
    if (c.to === p.id) warn(`Esfera "${p.id}": tiene una conexión a sí misma.`);
    const id = uniqueId(`hs_${p.id}_${c.to}`);
    hotspots.push({
      id,
      ...place(id, c.yaw, c.pitch, -5),
      targetPanorama: c.to,
      title: c.title ?? titleOf(c.to, panoramasIn),
      description: c.description ?? "",
      type: "360-image",
    });
  }
  for (const g of p.galleries ?? []) {
    if (!galleryIds.has(g.to)) {
      err(`Esfera "${p.id}": la galería "${g.to}" no existe en "galleries".`);
      continue;
    }
    const id = uniqueId(`hs_${p.id}_gal_${g.to}`);
    hotspots.push({
      id,
      ...place(id, g.yaw, g.pitch, -5),
      targetPanorama: g.to,
      title: g.title ?? titleOf(g.to, galleriesIn),
      description: g.description ?? "",
      type: "gallery",
    });
  }

  const infoPoints = (p.infoPoints ?? []).map((ip, i) => {
    if (!ip.title || !ip.content) {
      warn(`Esfera "${p.id}": el infoPoint #${i + 1} no tiene "title" o "content".`);
    }
    const id = uniqueId(`ip_${p.id}_${ip.id ?? i + 1}`);
    return {
      id,
      ...place(id, ip.yaw, ip.pitch, 10),
      title: ip.title ?? "",
      content: ip.content ?? "",
    };
  });

  pending.forEach((slot, i) => {
    const yaw = (360 / pending.length) * i;
    slot.position.splice(0, 3, ...toPosition(yaw, slot.defaultPitch));
  });
  if (pending.length) {
    warn(`Esfera "${p.id}": ${pending.length} punto(s) sin yaw/pitch se ubicaron automáticamente. Ajustalos con el editor (F2).`);
  }

  // Conservar los puntos que se crearon a mano en el editor
  for (const { kind, data } of previousEditorPoints.get(p.id) ?? []) {
    if (kind === "hotspot") {
      const exists =
        !data.targetPanorama ||
        (data.type === "gallery" ? galleryIds : panoramaIds).has(data.targetPanorama);
      if (exists) hotspots.push(data);
    } else {
      infoPoints.push(data);
    }
  }

  return {
    id: p.id,
    title: p.title ?? p.id,
    description: p.description ?? "",
    pathIndex,
    type: sphere && !sphere.error ? sphere.type : "equirectangular",
    hotspots,
    infoPoints,
  };
});

// Esferas sin forma de llegar
const reachable = new Set(
  panoramasOut.flatMap((p) => p.hotspots.filter((h) => h.type === "360-image").map((h) => h.targetPanorama))
);
for (const p of panoramasOut) {
  if (p.id !== initialPanorama && !reachable.has(p.id)) {
    warn(`Esfera "${p.id}": ninguna otra esfera la conecta (solo se llega desde el selector).`);
  }
}

// Carpetas huérfanas en public/
for (const [dir, ids, label] of [
  [OUT.spheres, panoramaIds, "public/textures"],
  [OUT.galleries, galleryIds, "public/galleries"],
]) {
  if (!isDir(dir)) continue;
  const orphans = fs.readdirSync(dir).filter((d) => isDir(path.join(dir, d)) && !ids.has(d));
  if (orphans.length) warn(`${label}: carpetas que no usa la ficha (se pueden borrar): ${orphans.join(", ")}`);
}

// ---------------------------------------------------------------------------
// Resultado
// ---------------------------------------------------------------------------
for (const w of warnings) console.warn(`⚠ ${w}`);

if (errors.length) {
  console.error(`\n✖ ${errors.length} error(es) en ${path.relative(ROOT, FICHA)}:`);
  for (const e of errors) console.error(`  - ${e}`);
  console.error("\nNo se escribió la configuración.");
  process.exit(1);
}

const config = {
  site,
  initialPanorama,
  panoramasPath: panoramasOut.map((p) => `/textures/${p.id}/`),
  galleriesPath: galleriesOut.map((g) => `/galleries/${g.id}/`),
  panoramas: panoramasOut,
  galleries: galleriesOut,
};

if (CHECK_ONLY) {
  console.log(`\n✔ Ficha válida: ${panoramasOut.length} esfera(s), ${galleriesOut.length} galería(s). (modo --check, no se escribió nada)`);
} else {
  fs.mkdirSync(path.dirname(OUT.config), { recursive: true });
  fs.writeFileSync(OUT.config, JSON.stringify(config, null, 2) + "\n", "utf-8");
  const hs = panoramasOut.reduce((n, p) => n + p.hotspots.length, 0);
  const ip = panoramasOut.reduce((n, p) => n + p.infoPoints.length, 0);
  console.log(
    `\n✔ Recorrido armado: ${panoramasOut.length} esfera(s), ${galleriesOut.length} galería(s), ${hs} hotspot(s), ${ip} infoPoint(s).\n  → ${path.relative(ROOT, OUT.config)}`
  );
}
