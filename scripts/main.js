window.PousadaApp = window.PousadaApp || {};

(function initializeApplication(app) {
  const { debounce, isMobile, isReducedMotion } = app.shared;
  const { createAmbientScene, setVisibility } = app.ambient;
  const { populateContent, refreshMotionSensitiveContent } = app.content;
  const { setDocumentVisibility: setHeroDocumentVisibility } = app.hero;
  const { setDocumentVisibility: setRoomDocumentVisibility } = app.rooms;

  function syncVisibilityState() {
    const isVisible = document.visibilityState === "visible";
    setVisibility(isVisible);
    setHeroDocumentVisibility(isVisible);
    setRoomDocumentVisibility(isVisible);
  }

  function handleViewportChange() {
    createAmbientScene();
    syncVisibilityState();
  }

  function handleMotionSettingChange() {
    createAmbientScene();
    refreshMotionSensitiveContent();
    syncVisibilityState();
  }

  populateContent();
  createAmbientScene();
  syncVisibilityState();

  document.addEventListener("visibilitychange", syncVisibilityState);
  window.addEventListener("resize", debounce(handleViewportChange, 180));

  if (typeof isReducedMotion.addEventListener === "function") {
    isReducedMotion.addEventListener("change", handleMotionSettingChange);
    isMobile.addEventListener("change", handleMotionSettingChange);
  } else {
    isReducedMotion.addListener(handleMotionSettingChange);
    isMobile.addListener(handleMotionSettingChange);
  }
})(window.PousadaApp);
