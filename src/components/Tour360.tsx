import React, { useEffect } from "react";
import { useTourStore } from "../store/tourStore";
import { applyBranding } from "../utils/applyBranding";
import { PanoramaViewer } from "./PanoramaViewer";
import { EditorPanel } from "./EditorPanel";
import { PanoramaSelector } from "./PanoramaSelector";
import { HotspotSelector } from "./HotspotSelector";
import { GalleryViewer } from "./GalleryViewer";
import { Notification } from "./Notification";
import { BrandHeader, InfoPanel, SiteActions } from "./SiteInfo";

const Tour360: React.FC = () => {
  const {
    currentPanorama,
    isLoading,
    error,
    initializeTour,
    isTransitioning,
    isEditMode,
    currentGallery,
    notificationMessage,
    isNotificationVisible,
    hideNotification,
    tourConfig,
  } = useTourStore();

  useEffect(() => {
    initializeTour();
  }, [initializeTour]);

  useEffect(() => {
    applyBranding(tourConfig.site);
  }, [tourConfig.site]);

  if (error) {
    return (
      <div className="tour360">
        <div className="tour360__ui">
          <div className="tour360__loading">
            <p>Error: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  const transitionOverlay = isTransitioning && (
    <div className="tour360__loading">
      <div className="tour360__loading-spinner"></div>
      <p>Cargando vista...</p>
    </div>
  );

  return (
    <>
      {/* Editor Panel - solo en modo desarrollo */}
      {isEditMode && <EditorPanel />}

      <Notification
        message={notificationMessage || ""}
        isVisible={isNotificationVisible}
        onClose={hideNotification}
      />

      <InfoPanel />

      {currentGallery ? (
        <div className="tour360">
          <GalleryViewer />

          <div className="tour360__top">
            <BrandHeader />
          </div>

          {!isLoading && (
            <div className="tour360__info">
              {currentGallery.note && (
                <div className="gallery-viewer__note">{currentGallery.note}</div>
              )}
              <div className="tour360__info-title">
                <h2>{currentGallery.title}</h2>
                <p>{currentGallery.description}</p>
              </div>
              <SiteActions />
            </div>
          )}

          {transitionOverlay}
        </div>
      ) : (
        <div className="tour360">
          <PanoramaViewer />

          <div className="tour360__ui">
            <div className="tour360__top">
              <BrandHeader />
              <div className="tour360__selectors-wrapper">
                <div className="tour360__selector-container">
                  <PanoramaSelector />
                </div>
                <div className="tour360__selector-container">
                  <HotspotSelector />
                </div>
              </div>
            </div>

            {currentPanorama && !isLoading && (
              <div className="tour360__info">
                <div className="tour360__info-title">
                  <h2>{currentPanorama.title}</h2>
                  <p>{currentPanorama.description}</p>
                </div>
                <SiteActions />
              </div>
            )}

            {transitionOverlay}
          </div>
        </div>
      )}
    </>
  );
};

export default Tour360;
