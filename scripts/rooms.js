window.PousadaApp = window.PousadaApp || {};

(function initializeRoomsModule(app) {
  const { buildWhatsAppUrl, byId, getContactConfig, isMobile, isReducedMotion } = app.shared;
  const roomCarouselStateByElement = new WeakMap();
  const roomCarouselStates = [];
  let roomCarouselObserver = null;
  let pageIsVisible = document.visibilityState === "visible";

  function clearGalleryIntervals() {
    roomCarouselStates.forEach((state) => {
      if (state.intervalId) {
        window.clearInterval(state.intervalId);
        state.intervalId = null;
      }
    });

    roomCarouselStates.length = 0;

    if (roomCarouselObserver) {
      roomCarouselObserver.disconnect();
      roomCarouselObserver = null;
    }
  }

  function loadRoomGalleryImage(image) {
    if (!image || !image.dataset.src) {
      return;
    }

    image.src = image.dataset.src;
    image.removeAttribute("data-src");
  }

  function stopRoomCarousel(state) {
    if (!state?.intervalId) {
      return;
    }

    window.clearInterval(state.intervalId);
    state.intervalId = null;
  }

  function syncRoomCarouselToggle(state) {
    if (!state?.toggle) {
      return;
    }

    const action = state.isPaused ? "Reproduzir" : "Pausar";
    const label = `${action} galeria de fotos: ${state.roomName}`;
    state.toggle.dataset.paused = state.isPaused ? "true" : "false";
    state.toggle.setAttribute("aria-label", label);
    state.toggle.setAttribute("aria-pressed", state.isPaused ? "true" : "false");
    state.toggle.title = label;
  }

  function setRoomCarouselPaused(state, isPaused) {
    if (!state) {
      return;
    }

    state.isPaused = isPaused;
    syncRoomCarouselToggle(state);

    if (state.isPaused) {
      stopRoomCarousel(state);
    } else {
      startRoomCarousel(state);
    }
  }

  function hydrateRoomCarousel(state) {
    if (!state || state.isHydrated) {
      return;
    }

    state.images.forEach((image) => {
      loadRoomGalleryImage(image);
    });
    state.isHydrated = true;
  }

  function startRoomCarousel(state) {
    if (!state || state.intervalId || state.isPaused || !state.isVisible || state.length < 2) {
      return;
    }

    hydrateRoomCarousel(state);
    state.intervalId = window.setInterval(() => {
      const nextIndex = (state.activeIndex + 1) % state.length;
      state.setActive(nextIndex);
    }, isMobile.matches ? 3800 : 3200);
  }

  function getRoomCarouselObserver() {
    if (roomCarouselObserver || typeof IntersectionObserver !== "function") {
      return roomCarouselObserver;
    }

    roomCarouselObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const state = roomCarouselStateByElement.get(entry.target);
          if (!state) {
            return;
          }

          const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
          state.isVisible = isVisible && pageIsVisible;

          if (entry.isIntersecting) {
            hydrateRoomCarousel(state);
          }

          if (state.isVisible) {
            startRoomCarousel(state);
          } else {
            stopRoomCarousel(state);
          }
        });
      },
      {
        threshold: [0, 0.35, 0.6],
        rootMargin: "120px 0px"
      }
    );

    return roomCarouselObserver;
  }

  function registerRoomCarousel(state) {
    roomCarouselStates.push(state);
    roomCarouselStateByElement.set(state.article, state);

    const observer = getRoomCarouselObserver();
    if (observer) {
      observer.observe(state.article);
      return;
    }

    state.isVisible = pageIsVisible;
    hydrateRoomCarousel(state);
    startRoomCarousel(state);
  }

  function renderRooms(items) {
    const grid = byId("rooms-grid");
    if (!grid || !Array.isArray(items)) {
      return;
    }

    clearGalleryIntervals();
    grid.replaceChildren();

    items.forEach((item) => {
      const article = document.createElement("article");
      article.className = "room-card";
      article.dataset.roomTheme = item.theme || "";
      let roomCarouselState = null;

      let media = null;
      if (item.image) {
        media = document.createElement("div");
        media.className = "room-media";

        if (Array.isArray(item.gallery) && item.gallery.length > 1) {
          let activeIndex = 0;
          const viewport = document.createElement("div");
          viewport.className = "room-carousel";

          const track = document.createElement("div");
          track.className = "room-track";

          const indicators = document.createElement("div");
          indicators.className = "room-carousel-indicators";
          indicators.setAttribute("role", "group");
          indicators.setAttribute("aria-label", `Fotos de ${item.name}`);

          const toggle = document.createElement("button");
          toggle.type = "button";
          toggle.className = "room-carousel-toggle";

          item.gallery.forEach((entry, entryIndex) => {
            const slide = document.createElement("figure");
            slide.className = "room-slide";
            slide.dataset.active = entryIndex === 0 ? "true" : "false";
            slide.setAttribute("aria-hidden", entryIndex === 0 ? "false" : "true");

            const image = document.createElement("img");
            image.className = "room-image";
            if (entryIndex === 0) {
              image.src = entry.image;
            } else {
              image.dataset.src = entry.image;
            }
            image.alt = entry.imageAlt || item.name;
            image.loading = "lazy";
            image.decoding = "async";
            image.fetchPriority = "low";
            image.width = 720;
            image.height = 960;

            const caption = document.createElement("figcaption");
            caption.className = "room-slide-label";
            caption.textContent = entry.label;

            slide.appendChild(image);
            slide.appendChild(caption);
            track.appendChild(slide);

            const indicator = document.createElement("button");
            indicator.type = "button";
            indicator.className = "room-carousel-dot";
            indicator.setAttribute(
              "aria-label",
              `Mostrar ${entry.label}, foto ${entryIndex + 1} de ${item.gallery.length}, ${item.name}`
            );
            indicator.setAttribute("aria-current", entryIndex === 0 ? "true" : "false");
            indicator.setAttribute("aria-pressed", entryIndex === 0 ? "true" : "false");
            indicator.dataset.active = entryIndex === 0 ? "true" : "false";

            indicator.addEventListener("click", () => {
              if (!roomCarouselState) {
                return;
              }

              roomCarouselState.setActive(entryIndex);
              setRoomCarouselPaused(roomCarouselState, true);
            });

            indicators.appendChild(indicator);
          });

          viewport.appendChild(track);
          media.appendChild(viewport);
          media.appendChild(indicators);
          media.appendChild(toggle);

          const slides = Array.from(track.querySelectorAll(".room-slide"));
          const dots = Array.from(indicators.querySelectorAll(".room-carousel-dot"));
          const images = slides.map((slide) => slide.querySelector(".room-image"));

          const setActiveGalleryItem = (nextIndex) => {
            activeIndex = nextIndex;
            loadRoomGalleryImage(images[activeIndex]);
            slides.forEach((slide, slideIndex) => {
              const isActive = slideIndex === activeIndex;
              slide.dataset.active = isActive ? "true" : "false";
              slide.setAttribute("aria-hidden", isActive ? "false" : "true");
            });
            dots.forEach((dot, dotIndex) => {
              const isActive = dotIndex === activeIndex;
              dot.dataset.active = isActive ? "true" : "false";
              dot.setAttribute("aria-current", isActive ? "true" : "false");
              dot.setAttribute("aria-pressed", isActive ? "true" : "false");
            });
          };

          roomCarouselState = {
            activeIndex,
            article,
            images,
            intervalId: null,
            isHydrated: false,
            isPaused: isReducedMotion.matches,
            isVisible: false,
            length: item.gallery.length,
            roomName: item.name,
            setActive(nextIndex) {
              setActiveGalleryItem(nextIndex);
              this.activeIndex = activeIndex;
            },
            toggle
          };

          toggle.addEventListener("click", () => {
            setRoomCarouselPaused(roomCarouselState, !roomCarouselState.isPaused);
          });
          syncRoomCarouselToggle(roomCarouselState);
        } else {
          const image = document.createElement("img");
          image.className = "room-image";
          image.src = item.image;
          image.alt = item.imageAlt || item.name;
          image.loading = "lazy";
          image.decoding = "async";
          image.fetchPriority = "low";
          image.width = 720;
          image.height = 960;
          media.appendChild(image);
        }
      } else if (item.placeholderText) {
        media = document.createElement("div");
        media.className = "room-media room-media-placeholder";

        const placeholder = document.createElement("div");
        placeholder.className = "room-media-copy";

        const placeholderTitle = document.createElement("strong");
        placeholderTitle.className = "room-media-title";
        placeholderTitle.textContent = item.name;

        const placeholderText = document.createElement("span");
        placeholderText.className = "room-media-text";
        placeholderText.textContent = item.placeholderText;

        placeholder.appendChild(placeholderTitle);
        placeholder.appendChild(placeholderText);
        media.appendChild(placeholder);
      }

      const top = document.createElement("div");
      top.className = "room-top";

      const title = document.createElement("h3");
      title.textContent = item.name;

      const subtitle = document.createElement("p");
      subtitle.className = "room-subtitle";
      subtitle.textContent = item.subtitle;

      top.appendChild(subtitle);

      const description = document.createElement("p");
      description.className = "room-description";
      description.textContent = item.description;

      const idealFor = document.createElement("p");
      idealFor.className = "room-ideal";
      idealFor.textContent = item.idealFor;

      const copy = document.createElement("div");
      copy.className = "room-copy";

      const meta = document.createElement("div");
      meta.className = "room-meta";

      const capacity = document.createElement("span");
      capacity.textContent = item.capacity;

      meta.appendChild(capacity);

      const features = document.createElement("ul");
      features.className = "room-features";

      if (Array.isArray(item.highlights)) {
        item.highlights.forEach((highlight) => {
          const feature = document.createElement("li");
          feature.textContent = highlight;
          features.appendChild(feature);
        });
      }

      const action = document.createElement("a");
      action.className = "button button-primary room-action";
      action.textContent = "Consultar disponibilidade";
      action.dataset.burstTheme = item.theme || "";
      const { whatsappNumber } = getContactConfig();
      const roomMessage =
        item.whatsappMessage ||
        `Ol\u00e1! Tenho interesse no ${item.name}. Pode me informar disponibilidade e valores?`;
      action.href = buildWhatsAppUrl(whatsappNumber, roomMessage) || item.catalogUrl || "#quartos";
      action.target = "_blank";
      action.rel = "noopener noreferrer";
      action.setAttribute("aria-label", `Consultar disponibilidade do ${item.name} pelo WhatsApp`);

      if (media) {
        article.appendChild(media);
      }

      copy.appendChild(top);
      copy.appendChild(title);
      copy.appendChild(idealFor);
      copy.appendChild(description);

      article.appendChild(copy);
      article.appendChild(meta);
      article.appendChild(features);
      article.appendChild(action);
      grid.appendChild(article);

      if (roomCarouselState) {
        registerRoomCarousel(roomCarouselState);
      }
    });
  }

  function syncRoomVisibility() {
    roomCarouselStates.forEach((state) => {
      if (!pageIsVisible) {
        state.isVisible = false;
        stopRoomCarousel(state);
        return;
      }

      const rect = state.article.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const visibleHeight = Math.min(rect.bottom, viewportHeight) - Math.max(rect.top, 0);
      state.isVisible = visibleHeight > rect.height * 0.35;

      if (state.isVisible) {
        startRoomCarousel(state);
      } else {
        stopRoomCarousel(state);
      }
    });
  }

  function setDocumentVisibility(isVisible) {
    pageIsVisible = isVisible;
    syncRoomVisibility();
  }

  app.rooms = {
    renderRooms,
    setDocumentVisibility
  };
})(window.PousadaApp);
