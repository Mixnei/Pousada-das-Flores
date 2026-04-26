window.PousadaApp = window.PousadaApp || {};

(function initializeButtonEffects(app) {
  const { burstAssets, isMobile, isReducedMotion, randomBetween } = app.shared;
  const buttonPetalHoverState = new WeakMap();

  function getBurstAssetSet(theme) {
    if (theme && burstAssets.themes[theme]) {
      return burstAssets.themes[theme];
    }

    return {
      flowers: burstAssets.flowers,
      petals: burstAssets.petals
    };
  }

  function wireButtonPetalHover(element, theme = "") {
    if (!element || element.dataset.hoverPetalsBound === "true") {
      return;
    }

    element.dataset.hoverPetalsBound = "true";
    buttonPetalHoverState.set(element, { intervalId: null, isHovering: false });

    function spawnPetalRain() {
      const resolvedTheme = theme || element.dataset.burstTheme || "flores";
      const burstSet = getBurstAssetSet(resolvedTheme);
      const layer = document.createElement("span");
      const particleCount = element.classList.contains("button-primary") ? 6 : 4;
      let remainingParticles = particleCount;

      layer.className = "button-petal-rain";
      layer.setAttribute("aria-hidden", "true");

      for (let index = 0; index < particleCount; index += 1) {
        const particle = document.createElement("span");
        const useFlowerAsset = Math.random() < 0.28;
        const assetList = useFlowerAsset ? burstSet.flowers : burstSet.petals;
        const flowerSizeBoost = resolvedTheme === "amarilis" ? 1.35 : 1;
        const size = useFlowerAsset
          ? randomBetween(30, 46) * flowerSizeBoost
          : randomBetween(16, 24);
        const driftMid = randomBetween(-9, 9);
        const driftEnd = driftMid * randomBetween(1.2, 1.65);
        const driftRotate = randomBetween(-42, 42);

        particle.className = "button-petal-rain-item";
        particle.style.width = `${size}px`;
        particle.style.height = `${size * (useFlowerAsset ? 1 : randomBetween(1.18, 1.34))}px`;
        particle.style.left = `${randomBetween(8, 88)}%`;
        particle.style.top = `${randomBetween(-34, -12)}%`;
        particle.style.setProperty("--petal-opacity", `${randomBetween(0.62, 0.92)}`);
        particle.style.setProperty(
          "--petal-image",
          assetList[Math.floor(Math.random() * assetList.length)]
        );
        particle.style.setProperty("--drift-x-mid", `${driftMid}px`);
        particle.style.setProperty("--drift-x-end", `${driftEnd}px`);
        particle.style.setProperty("--drift-rotate", `${driftRotate}deg`);
        particle.style.animationDelay = `${randomBetween(0, 260)}ms`;
        particle.style.animationDuration = `${randomBetween(1550, 2200)}ms`;
        particle.addEventListener(
          "animationend",
          () => {
            remainingParticles -= 1;
            if (remainingParticles <= 0) {
              layer.remove();
            }
          },
          { once: true }
        );

        layer.appendChild(particle);
      }

      element.appendChild(layer);
    }

    element.addEventListener("mouseenter", () => {
      if (isReducedMotion.matches || isMobile.matches) {
        return;
      }

      const state = buttonPetalHoverState.get(element);
      if (!state || state.isHovering) {
        return;
      }

      state.isHovering = true;
      spawnPetalRain();
      state.intervalId = window.setInterval(spawnPetalRain, 760);
    });

    element.addEventListener("mouseleave", () => {
      const state = buttonPetalHoverState.get(element);
      if (!state) {
        return;
      }

      state.isHovering = false;

      if (state.intervalId) {
        window.clearInterval(state.intervalId);
        state.intervalId = null;
      }
    });
  }

  function wireInteractiveButtons() {
    document.querySelectorAll(".button").forEach((button) => {
      if (button.closest(".hero-actions") || button.closest(".topbar")) {
        return;
      }

      wireButtonPetalHover(button);
    });
  }

  app.buttons = {
    wireInteractiveButtons
  };
})(window.PousadaApp);
