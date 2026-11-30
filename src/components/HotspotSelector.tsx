import React, { useState, useRef, useEffect } from "react";
import { useTourStore } from "../store/tourStore";
import "./HotspotSelector.scss";

export const HotspotSelector: React.FC = () => {
  const { currentPanorama, focusOnHotspot } = useTourStore();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Cerrar el menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleHotspotFocus = (hotspotId: string) => {
    focusOnHotspot(hotspotId);
    setIsOpen(false);
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  // Si no hay panorama actual o no tiene hotspots, no mostrar nada
  if (!currentPanorama || currentPanorama.hotspots.length === 0) {
    return null;
  }

  return (
    <div className="hotspot-selector" ref={dropdownRef}>
      <button
        className="hotspot-selector__trigger"
        onClick={toggleDropdown}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <svg
          className="hotspot-selector__trigger-icon-left"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="10" cy="10" r="3" fill="currentColor" />
          <circle
            cx="10"
            cy="10"
            r="7"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
        </svg>
        <span className="hotspot-selector__trigger-text">
          {`Puntos de interés (${currentPanorama.hotspots.length})`}
        </span>
        <svg
          className={`hotspot-selector__trigger-icon ${isOpen ? "open" : ""}`}
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 7.5L10 12.5L15 7.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="hotspot-selector__dropdown" role="listbox">
          <div className="hotspot-selector__list">
            {/* Lista de hotspots */}
            {currentPanorama.hotspots.map((hotspot) => (
              <button
                key={hotspot.id}
                className="hotspot-selector__item"
                onClick={() => handleHotspotFocus(hotspot.id)}
                role="option"
              >
                <div className="hotspot-selector__item-content">
                  <span className="hotspot-selector__item-title">
                    {hotspot.title}
                  </span>
                  {hotspot.description && (
                    <span className="hotspot-selector__item-description">
                      {hotspot.description}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
