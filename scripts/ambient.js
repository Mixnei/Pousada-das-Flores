window.PousadaApp = window.PousadaApp || {};

(function initializeAmbientModule(app) {
  const {
    burstAssets,
    byId,
    clamp,
    isMobile,
    isReducedMotion,
    lerp,
    randomBetween,
    shouldUseStaticMobileMode
  } = app.shared;
  const breezeState = {
    animationFrame: null,
    gusts: [],
    isVisible: document.visibilityState === "visible",
    lastFrameTime: 0
  };
  const petalState = {
    items: []
  };
  const WIND_TRAIL_SEGMENTS = 14;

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
          drift: Math.random() < 0.5 ? -1 : 1,
          radiusX: randomBetween(48, 92),
          radiusY: randomBetween(34, 74),
          spin: (Math.random() < 0.5 ? -1 : 1) * randomBetween(1.2, 1.8),
          width
        });
      }

      attempts += 1;
    }

    events.sort((first, second) => first.center - second.center);
    return events;
  }

  function createGustTiming() {
    const duration = randomBetween(5.6, 7.4);
    const leadIn = randomBetween(1.2, 4.8);
    const cooldown = randomBetween(2.4, 6.2);

    return {
      cooldown,
      cycle: leadIn + duration + cooldown,
      duration,
      leadIn
    };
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

  function stopAmbientAnimation() {
    if (breezeState.animationFrame) {
      window.cancelAnimationFrame(breezeState.animationFrame);
      breezeState.animationFrame = null;
    }

    breezeState.lastFrameTime = 0;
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

  function destroyPetals() {
    petalState.items = [];

    const backLayer = byId("petals");
    const frontLayer = byId("petals-front");

    if (backLayer) {
      backLayer.replaceChildren();
    }

    if (frontLayer) {
      frontLayer.replaceChildren();
    }
  }

  function destroyBreeze() {
    breezeState.gusts = [];

    const breeze = byId("breeze");
    if (breeze) {
      breeze.replaceChildren();
    }
  }

  function destroyAmbientScene() {
    stopAmbientAnimation();
    destroyBreeze();
    destroyPetals();
  }

  function getPetalSizeScale() {
    const sizeRoll = Math.random();

    if (sizeRoll < 0.22) {
      return randomBetween(0.54, 0.76);
    }

    if (sizeRoll < 0.82) {
      return randomBetween(0.86, 1.16);
    }

    return randomBetween(1.28, 1.68);
  }

  function createPetals() {
    const backLayer = byId("petals");
    if (!backLayer) {
      return;
    }

    const frontLayer = ensureFrontPetalLayer();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const totalPetals = isMobile.matches ? 26 : 42;
    const frontPetalEvery = isMobile.matches ? 14 : 12;
    const frontPetalOffset = Math.floor(Math.random() * frontPetalEvery);
    const giantPetalIndex = Math.floor(Math.random() * totalPetals);

    petalState.items = [];
    backLayer.replaceChildren();
    frontLayer.replaceChildren();

    for (let index = 0; index < totalPetals; index += 1) {
      const element = document.createElement("span");
      const isGiant = index === giantPetalIndex;
      const isFront = isGiant || (index + frontPetalOffset) % frontPetalEvery === 0;
      const reactsToWind = Math.random() < 0.55;
      const useFlowerAsset = !isGiant && index % 12 === 0;
      const depth = isFront ? randomBetween(1.04, 1.18) : randomBetween(0.82, 1.02);
      const sizeScale = useFlowerAsset ? randomBetween(0.82, 1.12) : getPetalSizeScale();
      const width = isGiant
        ? randomBetween(170, 230) * depth
        : (useFlowerAsset ? randomBetween(78, 110) : randomBetween(34, 50)) *
          sizeScale *
          depth;
      const height = width * (useFlowerAsset ? 1 : randomBetween(1.18, 1.34));
      const opacity = isGiant
        ? randomBetween(0.14, 0.22)
        : randomBetween(0.26, 0.54) * (isFront ? 1.12 : 0.94);
      const hueShift = randomBetween(-8, 10);
      const petalAsset = useFlowerAsset
        ? burstAssets.flowers[Math.floor(Math.random() * burstAssets.flowers.length)]
        : burstAssets.petals[Math.floor(Math.random() * burstAssets.petals.length)];

      element.className = `petal${isFront ? " petal-front" : ""}${isGiant ? " petal-giant" : ""}`;
      element.style.width = `${width}px`;
      element.style.height = `${height}px`;
      element.style.opacity = `${opacity}`;
      element.style.setProperty("--petal-image", petalAsset);
      element.style.setProperty("--petal-hue-rotate", `${hueShift}deg`);

      (isFront ? frontLayer : backLayer).appendChild(element);

      petalState.items.push({
        baseDrift: isGiant ? randomBetween(-3, 4) : randomBetween(-6, 9),
        baseFall: (isGiant ? randomBetween(12, 17) : randomBetween(20, 38)) * depth,
        depth,
        element,
        height,
        isGiant,
        phase: randomBetween(0, Math.PI * 2),
        reactsToWind,
        rotation: randomBetween(-25, 25),
        spinBase: isGiant ? randomBetween(-8, 8) : randomBetween(-28, 28),
        spinVelocity: isGiant ? randomBetween(-5, 5) : randomBetween(-16, 16),
        swayAmplitude: (isGiant ? randomBetween(52, 82) : randomBetween(18, 40)) * depth,
        swaySpeed: isGiant ? randomBetween(0.24, 0.42) : randomBetween(0.38, 0.88),
        time: randomBetween(0, 12),
        vx: isGiant ? randomBetween(-7, 7) : randomBetween(-14, 14),
        vy: isGiant ? randomBetween(10, 16) : randomBetween(16, 28),
        windResistance: isGiant
          ? randomBetween(0.24, 0.42)
          : reactsToWind
            ? randomBetween(0.74, 1.02)
            : randomBetween(0.3, 0.58),
        width,
        x: randomBetween(-80, viewportWidth + 40),
        y: randomBetween(-viewportHeight * 0.4, viewportHeight + 120)
      });
    }
  }

  function createBreeze() {
    const breeze = byId("breeze");
    if (!breeze) {
      return;
    }

    const gustCount = isMobile.matches ? 3 : window.innerWidth < 1180 ? 4 : 5;
    const baseTrailPointCount = isMobile.matches ? 12 : window.innerWidth < 1180 ? 18 : 24;

    breezeState.gusts = [];
    breeze.replaceChildren();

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

      const timing = createGustTiming();
      const trailPointCount = baseTrailPointCount + index * 3;
      const verticalBand = (index + randomBetween(0.18, 0.82)) / gustCount;

      breezeState.gusts.push({
        active: false,
        arcHeight: randomBetween(92, 148),
        baseYRatio: clamp(verticalBand, 0.28, 0.84),
        cooldown: timing.cooldown,
        curlEvents: createCurlEvents(),
        cycle: timing.cycle,
        duration: timing.duration,
        force: randomBetween(0.92, 1.22),
        head: null,
        history: [],
        influenceRadius: randomBetween(150, 210),
        leadIn: timing.leadIn,
        phase: randomBetween(0, Math.PI * 2),
        segments,
        spinDirection: Math.random() < 0.5 ? -1 : 1,
        tailCurl: randomBetween(18, 32),
        time: randomBetween(0, timing.cycle),
        trailJitterFrequency: randomBetween(3.8, 6.2),
        trailPointCount,
        trailSpread: randomBetween(30, 48),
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
    const activeTime = gust.time - gust.leadIn;
    if (activeTime < 0 || activeTime > gust.duration) {
      return null;
    }

    const progress = clamp(activeTime / gust.duration, 0, 1);
    const xProgress = easeInOutSine(progress);
    const envelope = Math.sin(progress * Math.PI);
    const primaryWave =
      Math.sin(progress * Math.PI * gust.waveFrequency + gust.phase) * gust.waveAmplitude;
    const secondaryWave =
      Math.sin(progress * Math.PI * gust.waveSecondaryFrequency + gust.phase * 1.7) *
      gust.waveSecondaryAmplitude;
    const lateralWander =
      Math.cos(progress * Math.PI * (gust.waveFrequency - 0.32) + gust.phase * 0.82) *
      gust.xWander *
      (0.36 + envelope * 0.64);
    const baseX = -220 + xProgress * (viewportWidth + 440) + lateralWander;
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
        const nextTiming = createGustTiming();
        gust.leadIn = nextTiming.leadIn;
        gust.duration = nextTiming.duration;
        gust.cooldown = nextTiming.cooldown;
        gust.cycle = nextTiming.cycle;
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
        petal.spinBase + Math.cos(petal.time * (petal.swaySpeed * 0.72) + petal.phase) * 18;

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

    if (shouldUseStaticMobileMode() || !breezeState.isVisible) {
      return;
    }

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

    if (shouldUseStaticMobileMode()) {
      destroyAmbientScene();
      return;
    }

    createBreeze();
    createPetals();

    if (breezeState.isVisible) {
      startAmbientAnimation();
    }
  }

  function setVisibility(isVisible) {
    breezeState.isVisible = isVisible;

    if (!isVisible) {
      stopAmbientAnimation();
      return;
    }

    if (!shouldUseStaticMobileMode() && !breezeState.animationFrame) {
      startAmbientAnimation();
    }
  }

  app.ambient = {
    createAmbientScene,
    setVisibility
  };
})(window.PousadaApp);
