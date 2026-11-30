import React, { useState, useRef, useEffect } from "react";
import { useTourStore } from "../store/tourStore";
import "./PanoramaSelector.scss";

export const PanoramaSelector: React.FC = () => {
  const {
    currentPanorama,
    navigateToPanorama,
    isTransitioning,
    getAllPanorama,
  } = useTourStore();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const panoramaIds = getAllPanorama();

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

  const handlePanoramaChange = async (panoramaId: string) => {
    if (isTransitioning || panoramaId === currentPanorama?.id) return;
    setIsOpen(false);
    await navigateToPanorama(panoramaId);
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className="panorama-selector" ref={dropdownRef}>
      <button
        className="panorama-selector__trigger"
        onClick={toggleDropdown}
        disabled={isTransitioning}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="panorama-selector__trigger-text">
          {currentPanorama?.title || "Seleccionar vista"}
        </span>
        <svg
          className={`panorama-selector__trigger-icon ${
            isOpen ? "open" : ""
          }`}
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
        <div className="panorama-selector__dropdown" role="listbox">
          <div className="panorama-selector__list">
            {panoramaIds.map((panorama) => (
              <button
                key={panorama.id}
                className={`panorama-selector__item ${
                  currentPanorama?.id === panorama.id ? "active" : ""
                }`}
                onClick={() => handlePanoramaChange(panorama.id)}
                disabled={isTransitioning}
                role="option"
                aria-selected={currentPanorama?.id === panorama.id}
              >
                <span className="panorama-selector__item-title">
                  {panorama.title}
                </span>
                {currentPanorama?.id === panorama.id && (
                  <svg
                    className="panorama-selector__item-check"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.5 4L6 11.5L2.5 8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
