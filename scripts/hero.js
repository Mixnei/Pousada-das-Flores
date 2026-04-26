window.PousadaApp = window.PousadaApp || {};

(function initializeHeroModule(app) {
  const { byId, isMobile, isReducedMotion } = app.shared;
  let heroSpaceIntervalId = null;
  let heroSpaceObserver = null;
  let heroSpaceState = null;
  let pageIsVisible = document.visibilityState === "visible";

  function clearHeroSpaceInterval() {
    if (heroSpaceIntervalId) {
      window.clearInterval(heroSpaceIntervalId);
      heroSpaceIntervalId = null;
    }
  }

  function stopHeroSpaceRotation() {
    clearHeroSpaceInterval();
  }

  function startHeroSpaceRotation() {
    if (
      !heroSpaceState ||
      heroSpaceIntervalId ||
      !heroSpaceState.isVisible ||
      heroSpaceState.length < 2 ||
      isReducedMotion.matches
    ) {
      return;
    }

    heroSpaceIntervalId = window.setInterval(() => {
      const nextIndex = (heroSpaceState.activeIndex + 1) % heroSpaceState.length;
      heroSpaceState.setActive(nextIndex);
    }, isMobile.matches ? 5200 : 4600);
  }

  function clearHeroSpaceTracking() {
    stopHeroSpaceRotation();

    if (heroSpaceObserver) {
      heroSpaceObserver.disconnect();
      heroSpaceObserver = null;
    }

    heroSpaceState = null;
  }

  function getHeroSpaceObserver() {
    if (heroSpaceObserver || typeof IntersectionObserver !== "function") {
      return heroSpaceObserver;
    }

    heroSpaceObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!heroSpaceState || entry.target !== heroSpaceState.element) {
            return;
          }

          heroSpaceState.isVisible =
            entry.isIntersecting && entry.intersectionRatio >= 0.35 && pageIsVisible;

          if (heroSpaceState.isVisible) {
            startHeroSpaceRotation();
          } else {
            stopHeroSpaceRotation();
          }
        });
      },
      {
        threshold: [0, 0.35, 0.6],
        rootMargin: "120px 0px"
      }
    );

    return heroSpaceObserver;
  }

  function registerHeroSpaceRotation(state) {
    heroSpaceState = state;

    const observer = getHeroSpaceObserver();
    if (observer) {
      observer.observe(state.element);
      return;
    }

    state.isVisible = pageIsVisible;
    startHeroSpaceRotation();
  }

  function renderHeroSpaces(items) {
    const stack = byId("hero-space-stack");
    if (!stack || !Array.isArray(items)) {
      return;
    }

    clearHeroSpaceTracking();

    const heroItems = items.filter((item) => item && item.image);
    if (!heroItems.length) {
      return;
    }

    let showcase = stack.querySelector(".hero-showcase");
    let main = stack.querySelector(".hero-showcase-main");
    let mainImage = stack.querySelector(".hero-showcase-image");
    let pictureSource = main?.querySelector("source");
    let caption = stack.querySelector(".hero-showcase-caption");
    let kicker = stack.querySelector(".hero-showcase-kicker");
    let title = stack.querySelector(".hero-showcase-title");

    if (!showcase || !main || !mainImage || !caption || !title) {
      stack.replaceChildren();

      showcase = document.createElement("div");
      showcase.className = "hero-showcase";

      main = document.createElement("figure");
      main.className = "hero-showcase-main";

      mainImage = document.createElement("img");
      mainImage.className = "hero-showcase-image";

      caption = document.createElement("figcaption");
      caption.className = "hero-showcase-caption";

      kicker = document.createElement("span");
      kicker.className = "hero-showcase-kicker";
      kicker.textContent = "Ambientes";

      title = document.createElement("strong");
      title.className = "hero-showcase-title";

      caption.appendChild(kicker);
      caption.appendChild(title);
      main.appendChild(mainImage);
      main.appendChild(caption);
      showcase.appendChild(main);
      stack.appendChild(showcase);
    }

    if (kicker) {
      kicker.textContent = "Ambientes";
    }

    mainImage.loading = "eager";
    mainImage.decoding = "async";
    mainImage.fetchPriority = "high";
    mainImage.width = 720;
    mainImage.height = 960;

    let activeIndex = 0;

    const applyHeroItem = (nextIndex) => {
      activeIndex = nextIndex;
      const item = heroItems[activeIndex];
      const srcset = item.imageSrcSet || item.image;

      if (pictureSource) {
        pictureSource.srcset = srcset;
        pictureSource.sizes = item.imageSizes || "";
      }

      mainImage.srcset = srcset;
      mainImage.sizes = item.imageSizes || "";
      mainImage.src = item.image;
      mainImage.alt = item.imageAlt || item.name;
      title.textContent = item.name;
    };

    applyHeroItem(0);

    registerHeroSpaceRotation({
      activeIndex,
      element: stack,
      isVisible: false,
      length: heroItems.length,
      setActive(nextIndex) {
        applyHeroItem(nextIndex);
        this.activeIndex = activeIndex;
      }
    });
  }

  function syncHeroVisibility() {
    if (!heroSpaceState) {
      return;
    }

    if (!pageIsVisible) {
      heroSpaceState.isVisible = false;
      stopHeroSpaceRotation();
      return;
    }

    const rect = heroSpaceState.element.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const visibleHeight = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);

    heroSpaceState.isVisible = visibleHeight > rect.height * 0.35;

    if (heroSpaceState.isVisible) {
      startHeroSpaceRotation();
    } else {
      stopHeroSpaceRotation();
    }
  }

  function setDocumentVisibility(isVisible) {
    pageIsVisible = isVisible;
    syncHeroVisibility();
  }

  app.hero = {
    renderHeroSpaces,
    setDocumentVisibility
  };
})(window.PousadaApp);
