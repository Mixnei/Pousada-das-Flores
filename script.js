const siteContent = window.siteContent || {};

const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const isMobile = window.matchMedia("(max-width: 768px)");
const breezeState = {
  animationFrame: null,
  gusts: [],
  isVisible: document.visibilityState === "visible",
  lastFrameTime: 0
};
const petalState = {
  items: []
};
const flowerBurstState = {
  isRunning: false
};
const galleryIntervals = [];
let heroSpaceIntervalId = null;
const WIND_TRAIL_SEGMENTS = 14;
const SVG_NS = "http://www.w3.org/2000/svg";
const burstAssets = {
  flowers: [
    'url("assets/lirio-flower.png")',
    'url("assets/amarilis-flower.png")',
    'url("assets/violeta-flower.png")',
    'url("assets/jasmim-flower.png")'
  ],
  petals: [
    'url("assets/lirio-petal.png")',
    'url("assets/amarilis-petal.png")',
    'url("assets/violeta-petal.png")',
    'url("assets/jasmim-petal.png")'
  ],
  themes: {
    amarilis: {
      flowers: ['url("assets/amarilis-flower.png")'],
      petals: ['url("assets/amarilis-petal.png")']
    },
    flores: {
      flowers: [
        'url("assets/lirio-flower.png")',
        'url("assets/amarilis-flower.png")',
        'url("assets/violeta-flower.png")',
        'url("assets/jasmim-flower.png")'
      ],
      petals: [
        'url("assets/lirio-petal.png")',
        'url("assets/amarilis-petal.png")',
        'url("assets/violeta-petal.png")',
        'url("assets/jasmim-petal.png")'
      ]
    },
    jasmim: {
      flowers: ['url("assets/jasmim-flower.png")'],
      petals: ['url("assets/jasmim-petal.png")']
    },
    lirio: {
      flowers: ['url("assets/lirio-flower.png")'],
      petals: ['url("assets/lirio-petal.png")']
    },
    violeta: {
      flowers: ['url("assets/violeta-flower.png")'],
      petals: ['url("assets/violeta-petal.png")']
    }
  }
};

function buildWhatsAppUrl(number, message) {
  const sanitizedNumber = String(number || "").replace(/\D/g, "");
  if (!sanitizedNumber) {
    return "#quartos";
  }
  return `https://wa.me/${sanitizedNumber}?text=${encodeURIComponent(message)}`;
}

function byId(id) {
  return document.getElementById(id);
}

function debounce(callback, delay) {
  let timeoutId = null;

  return () => {
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(callback, delay);
  };
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function lerp(start, end, value) {
  return start + (end - start) * value;
}

function createSvgNode(tagName) {
  return document.createElementNS(SVG_NS, tagName);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function clearGalleryIntervals() {
  while (galleryIntervals.length) {
    window.clearInterval(galleryIntervals.pop());
  }
}

function clearHeroSpaceInterval() {
  if (heroSpaceIntervalId) {
    window.clearInterval(heroSpaceIntervalId);
    heroSpaceIntervalId = null;
  }
}

function openWhatsAppTab(openUrl) {
  const opened = window.open(openUrl, "_blank");

  if (opened) {
    try {
      opened.opener = null;
    } catch (error) {
      // Some browsers may not allow changing opener after opening.
    }
  }
}

function easeInOutSine(value) {
  return -(Math.cos(Math.PI * value) - 1) / 2;
}

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

function normalizeAngle(angle) {
  let normalized = angle;

  while (normalized <= -180) {
    normalized += 360;
  }

  while (normalized > 180) {
    normalized -= 360;
  }

  return normalized;
}

function smoothAngleTransition(previousAngle, nextAngle, maxDelta) {
  if (typeof previousAngle !== "number") {
    return nextAngle;
  }

  const delta = normalizeAngle(nextAngle - previousAngle);
  return previousAngle + clamp(delta, -maxDelta, maxDelta);
}

function buildWindPath(points) {
  if (!points || points.length < 2) {
    return "";
  }

  const orderedPoints = [...points].reverse();
  let path = `M ${orderedPoints[0].x.toFixed(2)} ${orderedPoints[0].y.toFixed(2)}`;

  for (let index = 0; index < orderedPoints.length - 1; index += 1) {
    const previous = orderedPoints[index - 1] || orderedPoints[index];
    const current = orderedPoints[index];
    const next = orderedPoints[index + 1];
    const afterNext = orderedPoints[index + 2] || next;
    const controlPointOneX = current.x + (next.x - previous.x) / 6;
    const controlPointOneY = current.y + (next.y - previous.y) / 6;
    const controlPointTwoX = next.x - (afterNext.x - current.x) / 6;
    const controlPointTwoY = next.y - (afterNext.y - current.y) / 6;

    path +=
      ` C ${controlPointOneX.toFixed(2)} ${controlPointOneY.toFixed(2)}` +
      ` ${controlPointTwoX.toFixed(2)} ${controlPointTwoY.toFixed(2)}` +
      ` ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }

  return path;
}

function createCurlEvents() {
  const randomValue = Math.random();
  let targetCount = 2;

  if (randomValue > 0.74) {
    targetCount = 4;
  } else if (randomValue > 0.38) {
    targetCount = 3;
  }

  const events = [];
  let attempts = 0;

  while (events.length < targetCount && attempts < 16) {
    const width = randomBetween(0.1, 0.18);
    const center = randomBetween(0.16 + width, 0.84 - width);
    const overlaps = events.some((event) => {
      return Math.abs(center - event.center) < event.width + width + 0.06;
    });

    if (!overlaps) {
      events.push({
        center,
        width,
        drift: Math.random() < 0.5 ? -1 : 1,
        spin: (Math.random() < 0.5 ? -1 : 1) * randomBetween(1.2, 1.8),
        radiusX: randomBetween(48, 92),
        radiusY: randomBetween(34, 74)
      });
    }

    attempts += 1;
  }

  events.sort((first, second) => first.center - second.center);
  return events;
}

function prependTrailSamples(gust, point, previousPoint) {
  if (!previousPoint) {
    gust.history.unshift(point);
    return;
  }

  const deltaX = point.x - previousPoint.x;
  const deltaY = point.y - previousPoint.y;
  const distance = Math.hypot(deltaX, deltaY);
  const segmentCount = clamp(Math.ceil(distance / 20), 1, 5);
  const normalX = distance ? -deltaY / distance : 0;
  const normalY = distance ? deltaX / distance : 0;
  const rawSegmentAngle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
  const segmentAngle = smoothAngleTransition(previousPoint.angle, rawSegmentAngle, 18);
  const samples = [];

  for (let step = segmentCount; step >= 1; step -= 1) {
    const progress = step / segmentCount;
    const offsetEnvelope = Math.sin(progress * Math.PI);
    const curveOffset =
      offsetEnvelope *
      gust.tailCurl *
      (0.34 + point.intensity * 0.52) *
      gust.spinDirection;
    const noiseOffset =
      Math.sin(gust.time * gust.trailJitterFrequency + progress * Math.PI + gust.phase) *
      gust.trailSpread *
      0.16;
    const offset = curveOffset + noiseOffset;

    const previousSampleAngle = samples.length
      ? samples[samples.length - 1].angle
      : previousPoint.angle;

    samples.push({
      angle: smoothAngleTransition(previousSampleAngle, segmentAngle, 12),
      intensity: lerp(previousPoint.intensity, point.intensity, progress),
      x: lerp(previousPoint.x, point.x, progress) + normalX * offset,
      y: lerp(previousPoint.y, point.y, progress) + normalY * offset
    });
  }

  gust.history.unshift(...samples);
}

function setText(id, value) {
  const element = byId(id);
  if (element && value !== undefined && value !== null) {
    element.textContent = value;
  }
}

function setLink(id, href) {
  const element = byId(id);
  if (element && href) {
    element.href = href;
  }
}

function getBurstAssetSet(theme) {
  if (theme && burstAssets.themes[theme]) {
    return burstAssets.themes[theme];
  }

  return {
    flowers: burstAssets.flowers,
    petals: burstAssets.petals
  };
}

function wireBurstLink(element, options = {}) {
  if (!element || element.dataset.burstBound === "true") {
    return;
  }

  element.target = "_blank";
  element.rel = "noopener noreferrer";
  element.dataset.burstBound = "true";

  element.addEventListener("click", (event) => {
    if (!element.href || !element.href.startsWith("https://wa.me/")) {
      return;
    }

    if (isReducedMotion.matches) {
      return;
    }

    event.preventDefault();
    playFlowerBurst(element.href, options.theme || element.dataset.burstTheme || "");
  });
}

function playFlowerBurst(openUrl, theme = "") {
  const burstLayer = byId("flower-burst");
  if (!burstLayer) {
    openWhatsAppTab(openUrl);
    return;
  }

  if (isReducedMotion.matches) {
    openWhatsAppTab(openUrl);
    return;
  }

  if (flowerBurstState.isRunning) {
    return;
  }

  flowerBurstState.isRunning = true;
  burstLayer.innerHTML = "";
  burstLayer.classList.add("is-active");
  const burstSet = getBurstAssetSet(theme);
  const isCompactBurst = isMobile.matches;
  const burstProfile = isCompactBurst
      ? {
        flowerCount: 8,
        petalCount: 18,
        flowerSize: [112, 156],
        petalSize: [46, 68],
        flowerScale: [0.94, 1.16],
        petalScale: [0.76, 1.02],
        flowerDelay: [0, 70],
        petalDelay: [20, 100],
        flowerDuration: [720, 860],
        petalDuration: [660, 780],
        openDelay: 980,
        cleanupDelay: 1180
      }
      : {
        flowerCount: 16,
        petalCount: 30,
        flowerSize: [156, 218],
        petalSize: [64, 96],
        flowerScale: [1.02, 1.42],
        petalScale: [0.84, 1.18],
        flowerDelay: [0, 120],
        petalDelay: [40, 180],
        flowerDuration: [1050, 1050],
        petalDuration: [980, 980],
        openDelay: 1450,
        cleanupDelay: 1780
      };
  const edgePatterns = ["top", "right", "bottom", "left"];

  for (let index = 0; index < burstProfile.flowerCount; index += 1) {
    const flower = document.createElement("span");
    const size = randomBetween(...burstProfile.flowerSize);
    const edge = edgePatterns[index % edgePatterns.length];
    let startX;
    let startY;
    let endX;
    let endY;

    if (edge === "top") {
      startX = isCompactBurst ? randomBetween(4, 88) : randomBetween(-8, 92);
      startY = isCompactBurst ? randomBetween(-18, -4) : randomBetween(-28, -6);
      endX = startX + randomBetween(isCompactBurst ? -8 : -10, isCompactBurst ? 8 : 10);
      endY = isCompactBurst ? randomBetween(12, 24) : randomBetween(14, 36);
    } else if (edge === "right") {
      startX = isCompactBurst ? randomBetween(94, 106) : randomBetween(88, 112);
      startY = isCompactBurst ? randomBetween(4, 86) : randomBetween(-4, 90);
      endX = isCompactBurst ? randomBetween(66, 80) : randomBetween(58, 78);
      endY = startY + randomBetween(isCompactBurst ? -6 : -8, isCompactBurst ? 6 : 8);
    } else if (edge === "bottom") {
      startX = isCompactBurst ? randomBetween(4, 90) : randomBetween(-6, 94);
      startY = isCompactBurst ? randomBetween(92, 106) : randomBetween(84, 112);
      endX = startX + randomBetween(isCompactBurst ? -8 : -10, isCompactBurst ? 8 : 10);
      endY = isCompactBurst ? randomBetween(62, 78) : randomBetween(52, 72);
    } else {
      startX = isCompactBurst ? randomBetween(-18, -4) : randomBetween(-30, -8);
      startY = isCompactBurst ? randomBetween(4, 88) : randomBetween(-2, 92);
      endX = isCompactBurst ? randomBetween(12, 26) : randomBetween(8, 28);
      endY = startY + randomBetween(isCompactBurst ? -6 : -8, isCompactBurst ? 6 : 8);
    }

    const scale = randomBetween(...burstProfile.flowerScale);
    const rotateStart = randomBetween(-80, 80);
    const rotateEnd = rotateStart + randomBetween(-70, 70);

    flower.className = "burst-petal";
    flower.style.width = `${size}px`;
    flower.style.height = `${size}px`;
    flower.style.left = "0";
    flower.style.top = "0";
    flower.style.setProperty(
      "--flower-image",
      burstSet.flowers[Math.floor(Math.random() * burstSet.flowers.length)]
    );
    flower.style.setProperty("--start-x", `${startX}vw`);
    flower.style.setProperty("--start-y", `${startY}vh`);
    flower.style.setProperty("--end-x", `${endX}vw`);
    flower.style.setProperty("--end-y", `${endY}vh`);
    flower.style.setProperty("--scale", scale);
    flower.style.setProperty("--rotate-start", `${rotateStart}deg`);
    flower.style.setProperty("--rotate-end", `${rotateEnd}deg`);
    flower.style.setProperty("--end-opacity", `${randomBetween(0.88, 1)}`);
    flower.style.animationDelay = `${randomBetween(...burstProfile.flowerDelay)}ms`;
    flower.style.animationDuration = `${randomBetween(...burstProfile.flowerDuration)}ms`;
    flower.style.filter = `hue-rotate(${randomBetween(-8, 8)}deg) saturate(${randomBetween(0.95, 1.12)})`;

    burstLayer.appendChild(flower);
  }

  for (let index = 0; index < burstProfile.petalCount; index += 1) {
    const petal = document.createElement("span");
    const edge = edgePatterns[index % edgePatterns.length];
    const size = randomBetween(...burstProfile.petalSize);
    let startX;
    let startY;
    let endX;
    let endY;

    if (edge === "top") {
      startX = isCompactBurst ? randomBetween(6, 92) : randomBetween(-4, 100);
      startY = isCompactBurst ? randomBetween(-14, -2) : randomBetween(-18, -3);
      endX = isCompactBurst ? randomBetween(18, 82) : randomBetween(12, 88);
      endY = isCompactBurst ? randomBetween(18, 36) : randomBetween(18, 48);
    } else if (edge === "right") {
      startX = isCompactBurst ? randomBetween(96, 106) : randomBetween(95, 110);
      startY = isCompactBurst ? randomBetween(6, 94) : randomBetween(-4, 100);
      endX = isCompactBurst ? randomBetween(60, 78) : randomBetween(52, 82);
      endY = isCompactBurst ? randomBetween(18, 82) : randomBetween(12, 88);
    } else if (edge === "bottom") {
      startX = isCompactBurst ? randomBetween(6, 92) : randomBetween(-4, 100);
      startY = isCompactBurst ? randomBetween(92, 106) : randomBetween(90, 112);
      endX = isCompactBurst ? randomBetween(18, 82) : randomBetween(14, 86);
      endY = isCompactBurst ? randomBetween(54, 72) : randomBetween(46, 76);
    } else {
      startX = isCompactBurst ? randomBetween(-16, -2) : randomBetween(-22, -4);
      startY = isCompactBurst ? randomBetween(6, 94) : randomBetween(-4, 100);
      endX = isCompactBurst ? randomBetween(18, 34) : randomBetween(14, 42);
      endY = isCompactBurst ? randomBetween(18, 82) : randomBetween(12, 88);
    }

    const rotateStart = randomBetween(-180, 180);
    const rotateEnd = rotateStart + randomBetween(-220, 220);

    petal.className = "burst-petal is-small";
    petal.style.width = `${size}px`;
    petal.style.height = `${size * randomBetween(1.18, 1.42)}px`;
    petal.style.left = "0";
    petal.style.top = "0";
    petal.style.setProperty(
      "--flower-image",
      burstSet.petals[Math.floor(Math.random() * burstSet.petals.length)]
    );
    petal.style.setProperty("--start-x", `${startX}vw`);
    petal.style.setProperty("--start-y", `${startY}vh`);
    petal.style.setProperty("--end-x", `${endX}vw`);
    petal.style.setProperty("--end-y", `${endY}vh`);
    petal.style.setProperty("--scale", `${randomBetween(...burstProfile.petalScale)}`);
    petal.style.setProperty("--rotate-start", `${rotateStart}deg`);
    petal.style.setProperty("--rotate-end", `${rotateEnd}deg`);
    petal.style.setProperty("--end-opacity", `${randomBetween(0.72, 0.94)}`);
    petal.style.animationDelay = `${randomBetween(...burstProfile.petalDelay)}ms`;
    petal.style.animationDuration = `${randomBetween(...burstProfile.petalDuration)}ms`;
    petal.style.filter = `hue-rotate(${randomBetween(-18, 18)}deg) saturate(${randomBetween(0.95, 1.18)})`;

    burstLayer.appendChild(petal);
  }

  window.setTimeout(() => {
    openWhatsAppTab(openUrl);
  }, burstProfile.openDelay);

  window.setTimeout(() => {
    burstLayer.classList.remove("is-active");
    burstLayer.innerHTML = "";
    flowerBurstState.isRunning = false;
  }, burstProfile.cleanupDelay);
}

function renderHeroSpaces(items) {
  const stack = byId("hero-space-stack");
  if (!stack || !Array.isArray(items)) {
    return;
  }

  clearHeroSpaceInterval();

  stack.innerHTML = "";

  const heroItems = items.filter((item) => item && item.image);
  if (!heroItems.length) {
    return;
  }

  const showcase = document.createElement("div");
  showcase.className = "hero-showcase";

  const main = document.createElement("figure");
  main.className = "hero-showcase-main";

  const mainImage = document.createElement("img");
  mainImage.className = "hero-showcase-image";
  mainImage.loading = "eager";
  mainImage.decoding = "async";

  const caption = document.createElement("figcaption");
  caption.className = "hero-showcase-caption";

  const kicker = document.createElement("span");
  kicker.className = "hero-showcase-kicker";
  kicker.textContent = "Ambientes";

  const title = document.createElement("strong");
  title.className = "hero-showcase-title";

  caption.appendChild(kicker);
  caption.appendChild(title);
  main.appendChild(mainImage);
  main.appendChild(caption);

  let activeIndex = 0;

  const applyHeroItem = (nextIndex) => {
    activeIndex = nextIndex;
    const item = heroItems[activeIndex];
    mainImage.src = item.image;
    mainImage.alt = item.imageAlt || item.name;
    title.textContent = item.name;
  };

  showcase.appendChild(main);
  stack.appendChild(showcase);

  applyHeroItem(0);

  if (heroItems.length > 1 && !isReducedMotion.matches) {
    heroSpaceIntervalId = window.setInterval(() => {
      const nextIndex = (activeIndex + 1) % heroItems.length;
      applyHeroItem(nextIndex);
    }, 4600);
  }
}

function renderRooms(items) {
  const grid = byId("rooms-grid");
  if (!grid || !Array.isArray(items)) {
    return;
  }

  clearGalleryIntervals();
  grid.innerHTML = "";

  items.forEach((item) => {
    const article = document.createElement("article");
    article.className = "room-card";
    article.dataset.roomTheme = item.theme || "";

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

        item.gallery.forEach((entry, entryIndex) => {
          const slide = document.createElement("figure");
          slide.className = "room-slide";
          slide.dataset.active = entryIndex === 0 ? "true" : "false";

          const image = document.createElement("img");
          image.className = "room-image";
          image.src = entry.image;
          image.alt = entry.imageAlt || item.name;
          image.loading = entryIndex === 0 ? "eager" : "lazy";
          image.decoding = "async";

          const caption = document.createElement("figcaption");
          caption.className = "room-slide-label";
          caption.textContent = entry.label;

          slide.appendChild(image);
          slide.appendChild(caption);
          track.appendChild(slide);

          const indicator = document.createElement("button");
          indicator.type = "button";
          indicator.className = "room-carousel-dot";
          indicator.setAttribute("aria-label", `Mostrar ${entry.label}`);
          indicator.dataset.active = entryIndex === 0 ? "true" : "false";

          indicator.addEventListener("click", () => {
            setActiveGalleryItem(entryIndex);
          });

          indicators.appendChild(indicator);
        });

        viewport.appendChild(track);
        media.appendChild(viewport);
        media.appendChild(indicators);

        const setActiveGalleryItem = (nextIndex) => {
          activeIndex = nextIndex;
          track.querySelectorAll(".room-slide").forEach((slide, slideIndex) => {
            slide.dataset.active = slideIndex === activeIndex ? "true" : "false";
          });
          indicators.querySelectorAll(".room-carousel-dot").forEach((dot, dotIndex) => {
            dot.dataset.active = dotIndex === activeIndex ? "true" : "false";
          });
        };

        if (!isReducedMotion.matches) {
          const intervalId = window.setInterval(() => {
            const nextIndex = (activeIndex + 1) % item.gallery.length;
            setActiveGalleryItem(nextIndex);
          }, 3200);

          galleryIntervals.push(intervalId);
        }
      } else {
        const image = document.createElement("img");
        image.className = "room-image";
        image.src = item.image;
        image.alt = item.imageAlt || item.name;
        image.loading = "lazy";
        image.decoding = "async";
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

    if (item.tag) {
      const tag = document.createElement("span");
      tag.className = "room-tag";
      tag.textContent = item.tag;
      top.appendChild(tag);
    }

    top.appendChild(subtitle);

    const description = document.createElement("p");
    description.className = "room-description";
    description.textContent = item.description;

    const idealFor = document.createElement("p");
    idealFor.className = "room-ideal";
    idealFor.textContent = item.idealFor;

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
    action.className = "button button-soft";
    action.textContent = "Ver detalhes do quarto";
    action.dataset.burstTheme = item.theme || "";
    action.href = item.catalogUrl || "#quartos";
    wireBurstLink(action);

    if (media) {
      article.appendChild(media);
    }

    article.appendChild(top);
    article.appendChild(title);
    article.appendChild(idealFor);
    article.appendChild(description);
    article.appendChild(meta);
    article.appendChild(features);
    article.appendChild(action);
    grid.appendChild(article);
  });
}

function populateRoomChoice(items) {
  const select = byId("room-choice");
  if (!select || !Array.isArray(items)) {
    return;
  }

  select.innerHTML = "";

  items.forEach((item, index) => {
    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = item.name;
    option.selected = index === 0;
    select.appendChild(option);
  });
}

function populateContent() {
  setText("brand-name", siteContent.innName);
  setText("brand-tagline", siteContent.brandTagline);
  setText("hero-eyebrow", siteContent.home?.eyebrow);

  ["nav-whatsapp", "hero-whatsapp"].forEach((id) => {
    setLink(id, "#quartos");
  });

  renderHeroSpaces(siteContent.spaces);
  renderRooms(siteContent.rooms);
}

function refreshMotionSensitiveContent() {
  clearGalleryIntervals();
  clearHeroSpaceInterval();
  renderHeroSpaces(siteContent.spaces);
  renderRooms(siteContent.rooms);
}

function ensureFrontPetalLayer() {
  let frontLayer = byId("petals-front");

  if (!frontLayer) {
    frontLayer = document.createElement("div");
    frontLayer.id = "petals-front";
    frontLayer.className = "petals-front";
    frontLayer.setAttribute("aria-hidden", "true");
    document.body.appendChild(frontLayer);
  }

  return frontLayer;
}

function stopAmbientAnimation() {
  if (breezeState.animationFrame) {
    window.cancelAnimationFrame(breezeState.animationFrame);
    breezeState.animationFrame = null;
  }

  breezeState.lastFrameTime = 0;
}

function destroyPetals() {
  petalState.items = [];

  const backLayer = byId("petals");
  const frontLayer = byId("petals-front");

  if (backLayer) {
    backLayer.innerHTML = "";
  }

  if (frontLayer) {
    frontLayer.innerHTML = "";
  }
}

function destroyBreeze() {
  breezeState.gusts = [];

  const breeze = byId("breeze");
  if (breeze) {
    breeze.innerHTML = "";
  }
}

function destroyAmbientScene() {
  stopAmbientAnimation();
  destroyBreeze();
  destroyPetals();
}

function createPetals() {
  const backLayer = byId("petals");
  if (!backLayer) {
    return;
  }

  const frontLayer = ensureFrontPetalLayer();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const totalPetals = 42;
  const frontPetalEvery = 12;
  const frontPetalOffset = Math.floor(Math.random() * frontPetalEvery);

  petalState.items = [];
  backLayer.innerHTML = "";
  frontLayer.innerHTML = "";

  for (let index = 0; index < totalPetals; index += 1) {
    const element = document.createElement("span");
    const isFront = (index + frontPetalOffset) % frontPetalEvery === 0;
    const reactsToWind = Math.random() < 0.55;
    const useFlowerAsset = index % 12 === 0;
    const depth = isFront ? randomBetween(1.04, 1.18) : randomBetween(0.82, 1.02);
    const width = (useFlowerAsset ? randomBetween(78, 110) : randomBetween(34, 50)) * depth;
    const height = width * (useFlowerAsset ? 1 : randomBetween(1.18, 1.34));
    const opacity = randomBetween(0.26, 0.54) * (isFront ? 1.12 : 0.94);
    const hueShift = randomBetween(-8, 10);
    const petalAsset =
      useFlowerAsset
        ? burstAssets.flowers[Math.floor(Math.random() * burstAssets.flowers.length)]
        : burstAssets.petals[Math.floor(Math.random() * burstAssets.petals.length)];

    element.className = "petal";
    if (isFront) {
      element.classList.add("petal-front");
      frontLayer.appendChild(element);
    } else {
      backLayer.appendChild(element);
    }

    element.style.width = `${width}px`;
    element.style.height = `${height}px`;
    element.style.opacity = `${clamp(opacity, useFlowerAsset ? 0.16 : 0.24, useFlowerAsset ? 0.38 : 0.74)}`;
    element.style.setProperty("--petal-image", petalAsset);
    element.style.filter =
      `hue-rotate(${hueShift}deg) ` +
      `drop-shadow(0 8px 20px rgba(165, 94, 113, ${useFlowerAsset ? "0.08" : "0.12"}))`;

    petalState.items.push({
      baseDrift: randomBetween(-8, 10),
      baseFall: randomBetween(42, 70) * depth,
      depth,
      element,
      height,
      phase: randomBetween(0, Math.PI * 2),
      reactsToWind,
      rotation: randomBetween(0, 360),
      spinBase: randomBetween(-40, 40),
      spinVelocity: randomBetween(-16, 16),
      swayAmplitude: randomBetween(8, 22),
      swaySpeed: randomBetween(0.8, 1.6),
      time: randomBetween(0, 16),
      vx: randomBetween(-12, 12),
      vy: randomBetween(42, 76),
      windResistance: reactsToWind
        ? randomBetween(0.72, 1.08)
        : randomBetween(0.06, 0.16),
      x: randomBetween(-40, viewportWidth + 40),
      y: randomBetween(-viewportHeight * 1.1, viewportHeight * 0.92)
    });
  }
}

function createBreeze() {
  const breeze = byId("breeze");
  if (!breeze) {
    return;
  }

  const gustCount = window.innerWidth < 1180 ? 6 : 8;
  const baseTrailPointCount = window.innerWidth < 1180 ? 18 : 24;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  breezeState.gusts = [];
  breeze.innerHTML = "";

  for (let index = 0; index < gustCount; index += 1) {
    const trail = document.createElement("div");
    trail.className = "wind-trail";
    breeze.appendChild(trail);

    const segments = [];

    for (let segmentIndex = 0; segmentIndex < WIND_TRAIL_SEGMENTS; segmentIndex += 1) {
      const segment = document.createElement("span");
      segment.className = "wind-trail-dot";
      trail.appendChild(segment);
      segments.push(segment);
    }

    const duration = randomBetween(5.8, 7.2);
    const cooldown = randomBetween(1.1, 2.2);
    const trailPointCount = baseTrailPointCount + index * 3;

    breezeState.gusts.push({
      active: false,
      arcHeight: randomBetween(92, 148),
      baseYRatio: Math.random(),
      cooldown,
      cycle: duration + cooldown,
      curlEvents: createCurlEvents(),
      duration,
      force: randomBetween(0.92, 1.22),
      head: null,
      history: [],
      influenceRadius: randomBetween(150, 210),
      phase: randomBetween(0, Math.PI * 2),
      spinDirection: Math.random() < 0.5 ? -1 : 1,
      tailCurl: randomBetween(18, 32),
      segments,
      trailJitterFrequency: randomBetween(3.8, 6.2),
      trailPointCount,
      trailSpread: randomBetween(30, 48),
      time: randomBetween(0, duration + cooldown),
      verticalLift: randomBetween(38, 72),
      waveAmplitude: randomBetween(70, 140),
      waveFrequency: randomBetween(2.4, 3.6),
      waveSecondaryAmplitude: randomBetween(28, 52),
      waveSecondaryFrequency: randomBetween(4.8, 6.4),
      xWander: randomBetween(36, 72)
    });
  }
}

function computeGustState(gust, viewportWidth, viewportHeight) {
  if (gust.time > gust.duration) {
    return null;
  }

  const progress = clamp(gust.time / gust.duration, 0, 1);
  const xProgress = easeInOutSine(progress);
  const envelope = Math.sin(progress * Math.PI);
  const primaryWave =
    Math.sin(progress * Math.PI * gust.waveFrequency + gust.phase) *
    gust.waveAmplitude;
  const secondaryWave =
    Math.sin(progress * Math.PI * gust.waveSecondaryFrequency + gust.phase * 1.7) *
    gust.waveSecondaryAmplitude;
  const lateralWander =
    Math.cos(progress * Math.PI * (gust.waveFrequency - 0.32) + gust.phase * 0.82) *
    gust.xWander *
    (0.36 + envelope * 0.64);
  const baseX =
    -220 + xProgress * (viewportWidth + 440) + lateralWander;
  const baseY =
    viewportHeight * gust.baseYRatio -
    envelope * gust.arcHeight * 0.18 +
    primaryWave * (0.54 + envelope * 0.32) +
    secondaryWave * 0.76 +
    gust.spinDirection * envelope * gust.verticalLift;

  let x = baseX;
  let y = baseY;

  gust.curlEvents.forEach((event) => {
    const localProgress = clamp(
      (progress - (event.center - event.width)) / (event.width * 2),
      0,
      1
    );
    const influence = clamp(1 - Math.abs(progress - event.center) / event.width, 0, 1);

    if (!influence) {
      return;
    }

    const swirl = easeInOutSine(influence);
    const angle = localProgress * Math.PI * 2.8 * event.spin + gust.phase * 0.32;

    x += Math.sin(angle) * event.radiusX * swirl;
    y += Math.cos(angle) * event.radiusY * swirl + event.drift * 16 * swirl;
  });

  let intensity;
  if (progress < 0.22) {
    intensity = easeOutCubic(progress / 0.22);
  } else if (progress < 0.76) {
    intensity = 0.82 + Math.sin(((progress - 0.22) / 0.54) * Math.PI) * 0.14;
  } else {
    intensity = 1 - easeInOutSine((progress - 0.76) / 0.24);
  }

  return {
    intensity: clamp(intensity, 0, 1),
    x,
    y
  };
}

function updateBreeze(deltaSeconds, viewportWidth, viewportHeight) {
  breezeState.gusts.forEach((gust) => {
    const wasActive = gust.active;
    const previousTime = gust.time;
    gust.time = (gust.time + deltaSeconds) % gust.cycle;

    if (gust.time < previousTime) {
      gust.curlEvents = createCurlEvents();
      gust.history = [];
      gust.head = null;
      gust.active = false;
    }

    const gustState = computeGustState(gust, viewportWidth, viewportHeight);

    if (!gustState) {
      gust.active = false;
      gust.head = null;
      if (gust.history.length) {
        gust.history.length = Math.max(0, gust.history.length - 2);
      }
    } else {
      if (!wasActive) {
        gust.history = [];
      }

      const currentX = gustState.x;
      const currentY = gustState.y;
      const previousPoint = wasActive ? gust.head : null;
      const deltaX = previousPoint ? currentX - previousPoint.x : 48;
      const deltaY = previousPoint ? currentY - previousPoint.y : 0;
      const rawAngle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
      const angle = smoothAngleTransition(previousPoint?.angle, rawAngle, 16);
      const headPoint = {
        angle,
        intensity: gustState.intensity,
        x: currentX,
        y: currentY
      };

      gust.active = true;
      gust.head = headPoint;
      prependTrailSamples(gust, headPoint, previousPoint);

      if (gust.history.length > gust.trailPointCount * 2) {
        gust.history.length = gust.trailPointCount * 2;
      }
    }

    const trailPoints = gust.history.slice(0, gust.trailPointCount);
    if (trailPoints.length < 4) {
      gust.segments.forEach((segment) => {
        segment.style.opacity = "0";
      });
      return;
    }

    const leadPoint = trailPoints[0];
    const widthBoost = leadPoint ? leadPoint.intensity : 0.4;
    const trailOpacity = 0.34 + widthBoost * 0.34;

    gust.segments.forEach((segment, segmentIndex) => {
      const point = trailPoints[segmentIndex * 2];

      if (!point) {
        segment.style.opacity = "0";
        return;
      }

      const t = segmentIndex / Math.max(1, gust.segments.length - 1);
      const visibility = 1 - t;
      const width = lerp(34, 8, t) * (0.82 + widthBoost * 0.32);
      const height = lerp(7.5, 1.8, t) * (0.9 + widthBoost * 0.18);
      const stretch = 1 + visibility * 1.85 + point.intensity * 0.52;
      const lift = 0.84 + point.intensity * 0.24;

      segment.style.opacity = `${Math.max(0.06, visibility * point.intensity * trailOpacity)}`;
      segment.style.width = `${width.toFixed(2)}px`;
      segment.style.height = `${height.toFixed(2)}px`;
      segment.style.transform =
        `translate3d(${Math.round(point.x)}px, ${Math.round(point.y)}px, 0) ` +
        `rotate(${point.angle}deg) scaleX(${stretch.toFixed(2)}) scaleY(${lift.toFixed(2)})`;
    });
  });
}

function getWindForceForPetal(petal) {
  let totalForceX = 0;
  let totalForceY = 0;
  let totalLift = 0;
  let totalSpin = 0;

  breezeState.gusts.forEach((gust) => {
    if (!gust.active) {
      return;
    }

    for (let index = 0; index < gust.history.length; index += 4) {
      const point = gust.history[index];
      if (!point || point.intensity < 0.12) {
        continue;
      }

      const deltaX = petal.x - point.x;
      const deltaY = petal.y - point.y;
      const distance = Math.hypot(deltaX, deltaY);
      const radius = gust.influenceRadius * (0.86 + point.intensity * 0.44);

      if (distance > radius) {
        continue;
      }

      const strength =
        Math.pow(1 - distance / radius, 1.65) * point.intensity * gust.force;
      const angleRadians = (point.angle * Math.PI) / 180;

      totalForceX += Math.cos(angleRadians) * strength;
      totalForceY += Math.sin(angleRadians) * strength;
      totalLift += strength;
      totalSpin += gust.spinDirection * strength;
    }
  });

  if (Math.abs(totalForceX) < 0.02 && Math.abs(totalForceY) < 0.02 && totalLift < 0.03) {
    return { spin: 0, x: 0, y: 0 };
  }

  return {
    spin: totalSpin * 128 * petal.windResistance,
    x: totalForceX * 30 * petal.windResistance,
    y: totalForceY * 12 * petal.windResistance - totalLift * 6.5
  };
}

function resetPetal(petal, viewportWidth, viewportHeight) {
  petal.x = randomBetween(-60, viewportWidth + 60);
  petal.y = randomBetween(-viewportHeight * 0.42, -40);
  petal.phase = randomBetween(0, Math.PI * 2);
  petal.rotation = randomBetween(-24, 24);
  petal.spinVelocity = randomBetween(-16, 16);
  petal.vx = randomBetween(-12, 12);
  petal.vy = petal.baseFall * randomBetween(0.84, 1.06);
}

function updatePetals(deltaSeconds, viewportWidth, viewportHeight) {
  petalState.items.forEach((petal) => {
    petal.time += deltaSeconds;

    const ambientX =
      Math.sin(petal.time * petal.swaySpeed + petal.phase) * petal.swayAmplitude +
      petal.baseDrift;
    let targetVX = ambientX * 0.62;
    let targetVY = petal.baseFall;
    let spinTarget =
      petal.spinBase +
      Math.cos(petal.time * (petal.swaySpeed * 0.72) + petal.phase) * 18;

    if (petal.reactsToWind) {
      const windForce = getWindForceForPetal(petal);
      targetVX += windForce.x;
      targetVY += windForce.y;
      spinTarget += windForce.spin;
    }

    const velocityEase = petal.reactsToWind ? 1.85 : 1.12;
    const fallEase = petal.reactsToWind ? 1.18 : 0.9;
    const spinEase = petal.reactsToWind ? 1.34 : 0.94;

    petal.vx += (targetVX - petal.vx) * Math.min(deltaSeconds * velocityEase, 1);
    petal.vy += (targetVY - petal.vy) * Math.min(deltaSeconds * fallEase, 1);
    petal.spinVelocity +=
      (spinTarget - petal.spinVelocity) * Math.min(deltaSeconds * spinEase, 1);

    petal.x += petal.vx * deltaSeconds;
    petal.y += petal.vy * deltaSeconds;
    petal.rotation += petal.spinVelocity * deltaSeconds;

    if (
      petal.y > viewportHeight + petal.height + 30 ||
      petal.x > viewportWidth + 180 ||
      petal.x < -180
    ) {
      resetPetal(petal, viewportWidth, viewportHeight);
    }

    petal.element.style.transform =
      `translate3d(${petal.x.toFixed(2)}px, ${petal.y.toFixed(2)}px, 0) ` +
      `rotate(${petal.rotation}deg) scale(${petal.depth})`;
  });
}

function startAmbientAnimation() {
  stopAmbientAnimation();
  breezeState.lastFrameTime = performance.now();

  function animateAmbient(now) {
    if (!breezeState.isVisible) {
      breezeState.animationFrame = null;
      return;
    }

    const deltaSeconds = Math.min((now - breezeState.lastFrameTime) / 1000, 0.05);
    breezeState.lastFrameTime = now;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    updateBreeze(deltaSeconds, viewportWidth, viewportHeight);
    updatePetals(deltaSeconds, viewportWidth, viewportHeight);

    breezeState.animationFrame = window.requestAnimationFrame(animateAmbient);
  }

  breezeState.animationFrame = window.requestAnimationFrame(animateAmbient);
}

function createAmbientScene() {
  stopAmbientAnimation();

  if (isReducedMotion.matches || isMobile.matches) {
    destroyAmbientScene();
    return;
  }

  createBreeze();
  createPetals();

  if (breezeState.isVisible) {
    startAmbientAnimation();
  }
}

function handleViewportChange() {
  createAmbientScene();
}

populateContent();
createAmbientScene();

document.addEventListener("visibilitychange", () => {
  breezeState.isVisible = document.visibilityState === "visible";

  if (!breezeState.isVisible) {
    stopAmbientAnimation();
    return;
  }

  if (!isReducedMotion.matches && !isMobile.matches) {
    startAmbientAnimation();
  }
});

window.addEventListener("resize", debounce(handleViewportChange, 180));

if (typeof isReducedMotion.addEventListener === "function") {
  isReducedMotion.addEventListener("change", () => {
    createAmbientScene();
    refreshMotionSensitiveContent();
  });
  isMobile.addEventListener("change", handleViewportChange);
} else {
  isReducedMotion.addListener(() => {
    createAmbientScene();
    refreshMotionSensitiveContent();
  });
  isMobile.addListener(handleViewportChange);
}
