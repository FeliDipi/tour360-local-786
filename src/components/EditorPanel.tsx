import React, { useState } from "react";
import { useTourStore } from "../store/tourStore";
import type { Hotspot } from "../types/tour";
import styles from "./EditorPanel.module.scss";

export const EditorPanel: React.FC = () => {
  const {
    currentPanorama,
    getAllPanorama,
    selectPanoramaForEdit,
    updateHotspot,
    updateInfoPoint,
    updatePanorama,
    deleteHotspot,
    deleteInfoPoint,
    exportTourConfig,
    isEditMode,
    selectedHotspot,
    selectedInfoPoint,
    setSelectedHotspot,
    setSelectedInfoPoint,
    editingMode,
    setEditingMode,
    tourConfig,
    showNotification,
  } = useTourStore();

  const [isExpanded, setIsExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "panoramas" | "hotspots" | "infopoints"
  >("panoramas");

  // Form state para editar panorama
  const [panoramaForm, setPanoramaForm] = useState<{
    title: string;
    description: string;
  }>({
    title: "",
    description: "",
  });

  // Form state para editar hotspot
  const emptyHotspotForm = {
    title: "",
    description: "",
    targetPanorama: "",
    type: "360-image" as Hotspot["type"],
  };
  const [hotspotForm, setHotspotForm] = useState(emptyHotspotForm);
  const [isSaving, setIsSaving] = useState(false);

  // Form state para editar infopoint
  const [infoPointForm, setInfoPointForm] = useState<{
    title: string;
    content: string;
  }>({
    title: "",
    content: "",
  });

  const panoramaIds = getAllPanorama();

  // Cargar datos del panorama actual en el formulario
  React.useEffect(() => {
    if (currentPanorama) {
      setPanoramaForm({
        title: currentPanorama.title,
        description: currentPanorama.description,
      });
    }
  }, [currentPanorama]);

  // Cargar datos del hotspot seleccionado en el formulario
  React.useEffect(() => {
    if (selectedHotspot) {
      setHotspotForm({
        title: selectedHotspot.title,
        description: selectedHotspot.description || "",
        targetPanorama: selectedHotspot.targetPanorama,
        type: selectedHotspot.type || "360-image",
      });
      setActiveTab("hotspots");
    }
  }, [selectedHotspot]);

  // Cargar datos del infopoint seleccionado en el formulario
  React.useEffect(() => {
    if (selectedInfoPoint) {
      setInfoPointForm({
        title: selectedInfoPoint.title,
        content: selectedInfoPoint.content,
      });
      setActiveTab("infopoints");
    }
  }, [selectedInfoPoint]);

  const handleSavePanorama = () => {
    if (!currentPanorama) return;

    updatePanorama(
      currentPanorama.id,
      panoramaForm.title,
      panoramaForm.description
    );
  };

  const handleSaveHotspot = () => {
    if (!selectedHotspot) return;

    updateHotspot(selectedHotspot.id, {
      ...selectedHotspot,
      title: hotspotForm.title,
      description: hotspotForm.description,
      targetPanorama: hotspotForm.targetPanorama,
      type: hotspotForm.type,
    });

    setSelectedHotspot(null);
    setHotspotForm(emptyHotspotForm);
  };

  const handleDeleteHotspot = () => {
    if (!selectedHotspot) return;

    deleteHotspot(selectedHotspot.id);
    setSelectedHotspot(null);
    setHotspotForm(emptyHotspotForm);
  };

  const handleSaveInfoPoint = () => {
    if (!selectedInfoPoint) return;

    updateInfoPoint(selectedInfoPoint.id, {
      ...selectedInfoPoint,
      title: infoPointForm.title,
      content: infoPointForm.content,
    });

    setSelectedInfoPoint(null);
    setInfoPointForm({ title: "", content: "" });
  };

  const handleDeleteInfoPoint = () => {
    if (!selectedInfoPoint) return;

    deleteInfoPoint(selectedInfoPoint.id);
    setSelectedInfoPoint(null);
    setInfoPointForm({ title: "", content: "" });
  };

  // Solo en `npm run dev`: escribe public/data/tour-config.json vía el plugin de Vite
  const handleSaveToProject = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/__tour/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exportTourConfig(), null, 2),
      });
      if (!res.ok) throw new Error(await res.text());
      showNotification("Guardado en public/data/tour-config.json");
    } catch (error) {
      console.error(error);
      showNotification("No se pudo guardar. ¿Está corriendo npm run dev?");
    } finally {
      setIsSaving(false);
    }
  };

  const targetTitle = (hotspot: Hotspot) => {
    const list =
      hotspot.type === "gallery" ? tourConfig.galleries : panoramaIds;
    const target = list.find((t) => t.id === hotspot.targetPanorama);
    if (!target) return "Sin destino";
    return `${hotspot.type === "gallery" ? "Galería" : "Esfera"}: ${
      target.title
    }`;
  };

  const handleExportConfig = () => {
    const config = exportTourConfig();
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tour-config-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isEditMode) return null;

  return (
    <div className={`editor-panel ${isExpanded ? "expanded" : "collapsed"}`}>
      <div className="editor-panel__header">
        <h3>Editor Mode</h3>
        <button
          className="editor-panel__toggle"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? "−" : "+"}
        </button>
      </div>

      {isExpanded && (
        <div className="editor-panel__content">
          {/* Switch para cambiar entre Hotspot e InfoPoint */}
          <div className="editor-panel__mode-switch">
            <label className="editor-panel__mode-label">
              <span>Modo de Edición:</span>
              <div className="editor-panel__switch-container">
                <button
                  className={`editor-panel__switch-btn ${
                    editingMode === "hotspot" ? "active" : ""
                  }`}
                  onClick={() => setEditingMode("hotspot")}
                >
                  Hotspots
                </button>
                <button
                  className={`editor-panel__switch-btn ${
                    editingMode === "infopoint" ? "active" : ""
                  }`}
                  onClick={() => setEditingMode("infopoint")}
                >
                  InfoPoints
                </button>
              </div>
            </label>
            <div className="editor-panel__info">
              <p>
                <strong>Actual:</strong> {currentPanorama?.title || "N/A"}
              </p>
              <p className="editor-panel__help">
                Presiona <kbd>F2</kbd> en la posición del mouse para agregar
                nuevos {editingMode === "hotspot" ? "Hotspots" : "InfoPoints"}.
                Con un punto seleccionado, <kbd>F2</kbd> lo reubica.
              </p>
            </div>
          </div>

          <div className="editor-panel__tabs">
            <button
              className={`editor-panel__tab ${
                activeTab === "panoramas" ? "active" : ""
              }`}
              onClick={() => setActiveTab("panoramas")}
            >
              Panoramas
            </button>
            <button
              className={`editor-panel__tab ${
                activeTab === "hotspots" ? "active" : ""
              }`}
              onClick={() => setActiveTab("hotspots")}
            >
              Hotspots ({currentPanorama?.hotspots.length || 0})
            </button>
            <button
              className={`editor-panel__tab ${
                activeTab === "infopoints" ? "active" : ""
              }`}
              onClick={() => setActiveTab("infopoints")}
            >
              InfoPoints ({currentPanorama?.infoPoints?.length || 0})
            </button>
          </div>

          {activeTab === "panoramas" && (
            <div className="editor-panel__section">
              <div className="editor-panel__panorama-edit-section">
                <h4>Editar Ubicación Actual</h4>
                
                <div className="editor-panel__form">
                  <div className="editor-panel__form-group">
                    <label>Título:</label>
                    <input
                      type="text"
                      value={panoramaForm.title}
                      onChange={(e) =>
                        setPanoramaForm({
                          ...panoramaForm,
                          title: e.target.value,
                        })
                      }
                      placeholder="Título del panorama"
                    />
                  </div>

                  <div className="editor-panel__form-group">
                    <label>Descripción:</label>
                    <textarea
                      value={panoramaForm.description}
                      onChange={(e) =>
                        setPanoramaForm({
                          ...panoramaForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Descripción del panorama"
                      rows={3}
                    />
                  </div>

                  <div className="editor-panel__form-actions">
                    <button
                      className="editor-panel__btn editor-panel__btn--primary"
                      onClick={handleSavePanorama}
                    >
                      Guardar Cambios
                    </button>
                  </div>
                </div>
              </div>

              <div className="editor-panel__panorama-list-section">
                <h4>Seleccionar Panorama</h4>
                <div className="editor-panel__panorama-list">
                  {panoramaIds.map((p) => (
                    <button
                      key={p.id}
                      className={`editor-panel__panorama-item ${
                        currentPanorama?.id === p.id ? "active" : ""
                      }`}
                      onClick={() => selectPanoramaForEdit(p.id)}
                    >
                      {p.title}
                      {currentPanorama?.id === p.id}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "hotspots" && (
            <div className="editor-panel__section">
              {selectedHotspot ? (
                <div className="editor-panel__form">
                  <h4>Editar Punto de Interés</h4>

                  <div className="editor-panel__form-group">
                    <label>Título:</label>
                    <input
                      type="text"
                      value={hotspotForm.title}
                      onChange={(e) =>
                        setHotspotForm({
                          ...hotspotForm,
                          title: e.target.value,
                        })
                      }
                      placeholder="Ej: Ir a la habitación"
                    />
                  </div>

                  <div className="editor-panel__form-group">
                    <label>Descripción:</label>
                    <textarea
                      value={hotspotForm.description}
                      onChange={(e) =>
                        setHotspotForm({
                          ...hotspotForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Descripción opcional del punto de interés"
                      rows={3}
                    />
                  </div>

                  <div className="editor-panel__form-group">
                    <label>Tipo:</label>
                    <select
                      value={hotspotForm.type}
                      onChange={(e) =>
                        setHotspotForm({
                          ...hotspotForm,
                          type: e.target.value as Hotspot["type"],
                          targetPanorama: "",
                        })
                      }
                    >
                      <option value="360-image">Ir a otra esfera 360</option>
                      <option value="gallery">Abrir galería</option>
                    </select>
                  </div>

                  <div className="editor-panel__form-group">
                    <label>
                      {hotspotForm.type === "gallery"
                        ? "Galería:"
                        : "Ir a esfera:"}
                    </label>
                    <select
                      value={hotspotForm.targetPanorama}
                      onChange={(e) =>
                        setHotspotForm({
                          ...hotspotForm,
                          targetPanorama: e.target.value,
                        })
                      }
                    >
                      <option value="">— Sin destino (próximamente) —</option>
                      {(hotspotForm.type === "gallery"
                        ? tourConfig.galleries
                        : panoramaIds
                      ).map((t) => (
                        <option
                          key={t.id}
                          value={t.id}
                          className="editor-panel__form-group-option"
                        >
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="editor-panel__form-group">
                    <small>
                      Posición: [{selectedHotspot.position.join(", ")}]
                    </small>
                  </div>

                  <div className="editor-panel__form-actions">
                    <button
                      className="editor-panel__btn editor-panel__btn--primary"
                      onClick={handleSaveHotspot}
                    >
                      Guardar
                    </button>
                    <button
                      className="editor-panel__btn editor-panel__btn--danger"
                      onClick={handleDeleteHotspot}
                    >
                      Eliminar
                    </button>
                    <button
                      className="editor-panel__btn"
                      onClick={() => {
                        setSelectedHotspot(null);
                        setHotspotForm(emptyHotspotForm);
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="editor-panel__hotspot-list">
                  <h4>Lista de Puntos de Interés</h4>
                  {currentPanorama?.hotspots.length === 0 ? (
                    <p className="editor-panel__empty">
                      No hay puntos de interés. Presiona F2 sobre el panorama
                      para agregar uno.
                    </p>
                  ) : (
                    currentPanorama?.hotspots.map((hotspot) => (
                      <div
                        key={hotspot.id}
                        className="editor-panel__hotspot-item"
                        onClick={() => setSelectedHotspot(hotspot)}
                      >
                        <strong>{hotspot.title}</strong>
                        <small>→ {targetTitle(hotspot)}</small>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Pestaña de InfoPoints */}
          {activeTab === "infopoints" && (
            <div className="editor-panel__section">
              {selectedInfoPoint ? (
                <div className="editor-panel__form">
                  <h4>Editar InfoPoint</h4>

                  <div className="editor-panel__form-group">
                    <label>Título</label>
                    <input
                      type="text"
                      value={infoPointForm.title}
                      onChange={(e) =>
                        setInfoPointForm({
                          ...infoPointForm,
                          title: e.target.value,
                        })
                      }
                      placeholder="Título del punto informativo"
                    />
                  </div>

                  <div className="editor-panel__form-group">
                    <label>Contenido</label>
                    <textarea
                      value={infoPointForm.content}
                      onChange={(e) =>
                        setInfoPointForm({
                          ...infoPointForm,
                          content: e.target.value,
                        })
                      }
                      placeholder="Texto informativo que se mostrará"
                      rows={4}
                    />
                  </div>

                  <div className="editor-panel__form-group">
                    <small>
                      Posición: [{selectedInfoPoint.position.join(", ")}]
                    </small>
                  </div>

                  <div className="editor-panel__form-actions">
                    <button
                      className="editor-panel__btn editor-panel__btn--primary"
                      onClick={handleSaveInfoPoint}
                    >
                      Guardar
                    </button>
                    <button
                      className="editor-panel__btn editor-panel__btn--danger"
                      onClick={handleDeleteInfoPoint}
                    >
                      Eliminar
                    </button>
                    <button
                      className="editor-panel__btn"
                      onClick={() => {
                        setSelectedInfoPoint(null);
                        setInfoPointForm({
                          title: "",
                          content: "",
                        });
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles["editor-panel__infopoint-list"]}>
                  <h4>Lista de Puntos Informativos</h4>
                  {!currentPanorama?.infoPoints ||
                  currentPanorama?.infoPoints.length === 0 ? (
                    <p className={styles["editor-panel__empty"]}>
                      No hay puntos informativos. Cambia al modo InfoPoint y
                      presiona F2 para agregar uno.
                    </p>
                  ) : (
                    currentPanorama?.infoPoints.map((infoPoint) => (
                      <div
                        key={infoPoint.id}
                        className={styles["editor-panel__infopoint-item"]}
                        onClick={() => setSelectedInfoPoint(infoPoint)}
                      >
                        <strong>{infoPoint.title}</strong>
                        <small>{infoPoint.content.substring(0, 50)}...</small>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {import.meta.env.DEV && (
            <button
              className="editor-panel__btn editor-panel__btn--export"
              onClick={handleSaveToProject}
              disabled={isSaving}
            >
              {isSaving ? "Guardando..." : "Guardar en el proyecto"}
            </button>
          )}
          <button className="editor-panel__btn" onClick={handleExportConfig}>
            Descargar JSON
          </button>
        </div>
      )}
    </div>
  );
};
