import React, { useState, useEffect, useCallback } from "react";
import { useTourStore } from "../store/tourStore";
import "./GalleryViewer.scss";

export const GalleryViewer: React.FC = () => {
  const { currentGallery, tourConfig, navigateBackToPanorama } = useTourStore();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Minimum swipe distance (in px)
  const minSwipeDistance = 50;

  const images = currentGallery?.images || [];
  const galleryPath = currentGallery
    ? tourConfig.galleriesPath[currentGallery.pathIndex]
    : "";

  // Auto-play functionality (always on, no toggle)
  useEffect(() => {
    if (images.length === 0) return;

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 3000); // Change image every 3 seconds

    return () => clearInterval(interval);
  }, [images.length]);

  const goToImage = useCallback((index: number) => {
    setCurrentImageIndex(index);
  }, []);

  const goToPrevious = useCallback(() => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  const goToNext = useCallback(() => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  // Touch handlers for swipe
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      goToNext();
    } else if (isRightSwipe) {
      goToPrevious();
    }
  };

  if (!currentGallery) {
    return null;
  }

  const currentImageUrl = `${galleryPath}${images[currentImageIndex]?.fileName}`;

  return (
    <div className="gallery-viewer">
      {/* Close button - top right */}
      <button
        className="gallery-viewer__close-button"
        onClick={navigateBackToPanorama}
        aria-label="Cerrar galería"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      {/* Main image container */}
      <div
        className="gallery-viewer__main"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <button
          className="gallery-viewer__nav gallery-viewer__nav--prev"
          onClick={goToPrevious}
          aria-label="Imagen anterior"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="gallery-viewer__image-container">
          <img
            src={currentImageUrl}
            alt={`${currentGallery.title} - Imagen ${currentImageIndex + 1}`}
            className="gallery-viewer__image"
          />
        </div>

        <button
          className="gallery-viewer__nav gallery-viewer__nav--next"
          onClick={goToNext}
          aria-label="Imagen siguiente"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Bottom controls */}
      <div className="gallery-viewer__controls">
        {/* Dots indicator */}
        <div className="gallery-viewer__dots">
          {images.map((_image, index) => (
            <button
              key={index}
              className={`gallery-viewer__dot ${
                index === currentImageIndex ? "active" : ""
              }`}
              onClick={() => goToImage(index)}
              aria-label={`Ir a imagen ${index + 1}`}
            />
          ))}
        </div>

        {/* Image counter */}
        <div className="gallery-viewer__counter">
          {currentImageIndex + 1} / {images.length}
        </div>
      </div>
    </div>
  );
};
