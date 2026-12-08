const root = document.documentElement;
const title = document.getElementById("name");
const textsToHide = [...document.querySelectorAll(".intro, .hint")];
const themeButton = document.getElementById("modoOscuro");
const controlsToggle = document.getElementById("controls-toggle");
const controlsPanel = document.getElementById("particle-controls");
const controlsClose = document.getElementById("controls-close");
const particleSizeControl = document.getElementById("particle-size-control");
const particleSizeValue = document.getElementById("particle-size-value");
const particleSpeedControl = document.getElementById("particle-speed-control");
const particleSpeedValue = document.getElementById("particle-speed-value");
const particleBirthControl = document.getElementById("particle-birth-control");
const particleBirthValue = document.getElementById("particle-birth-value");
const particleDurationControl = document.getElementById("particle-duration-control");
const particleDurationValue = document.getElementById("particle-duration-value");
const particleCountControl = document.getElementById("particle-count-control");
const particleCountValue = document.getElementById("particle-count-value");
const gravityStrengthControl = document.getElementById("gravity-strength-control");
const gravityStrengthValue = document.getElementById("gravity-strength-value");
const gravityDial = document.getElementById("gravity-dial");
const gravityDirectionValue = document.getElementById("gravity-direction-value");
const liquidCanvas = document.getElementById("liquid-canvas");
const liquidContext = liquidCanvas.getContext("2d");
const canvas = document.getElementById("particle-canvas");
const context = canvas.getContext("2d");
const cellSize = 10;
const liquidPointCount = 48;
const liquidPoints = new Float32Array(liquidPointCount * 2);
const palettes = [
  ["#00e5ff", "#ffffff", "#315bff", "#ff35c8", "#000000"],
  ["#38f5ff", "#ffffff", "#145cff", "#fa4bd7", "#000000"],
  ["#00cfe8", "#ffffff", "#4b72ff", "#ff58b5", "#000000"],
  ["#52ecff", "#ffffff", "#394bff", "#ff38a8", "#000000"]
];
const accentColors = [
  { light: "#00758a", dark: "#47eaff" },
  { light: "#b20f81", dark: "#ff66cf" },
  { light: "#304fe5", dark: "#8da5ff" }
];
const sliderColorCycles = [];
const gravityDirectionNames = ["Este", "Sureste", "Sur", "Suroeste", "Oeste", "Noroeste", "Norte", "Noreste"];
const darkTitlePalettes = [
  ["#8df5ff", "#ffffff", "#9bb2ff", "#ff8cde"],
  ["#94f8ff", "#ffffff", "#91aaff", "#ff9be4"],
  ["#8ff0ff", "#ffffff", "#a2b7ff", "#ff9bd0"],
  ["#a2f8ff", "#ffffff", "#a5afff", "#ff8fe0"]
];
const particles = [];
const bursts = [];
const letterParticlePresets = new WeakMap();
const pointer = { x: 0, y: 0, active: false, lastMoveAt: 0, movementX: 0, movementY: 0 };
const camera = { x: 0, y: 0 };
const renderedCamera = { x: 0, y: 0 };
let palette = palettes[0];
let accentColorIndex = 2;
let particleSize = 1;
let particleSpeed = 1;
let particleBirthRate = 90;
let particleDuration = 400;
let mousePull = 0.045;
let targetParticleCount = 180;
let particleCountCustomized = false;
let gravityStrength = 0.15;
let gravityDirection = Math.PI / 2;
let birthAccumulator = 0;
let width = 0;
let height = 0;
let pixelRatio = 1;
let lastFrame = 0;
let lastLiquidFrame = 0;
let animationFrameId = null;
let resizeFrameId = null;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function randomSliderValue(control) {
  const min = Number(control.min);
  const max = Number(control.max);
  const step = Number(control.step);
  const stepCount = Math.round((max - min) / step);
  const stepIndex = Math.floor(Math.random() * (stepCount + 1));
  const precision = Math.max(
    (control.min.split(".")[1] || "").length,
    (control.step.split(".")[1] || "").length
  );
  return Number((min + stepIndex * step).toFixed(precision));
}

function createParticlePreset() {
  return {
    palette: palettes[Math.floor(Math.random() * palettes.length)],
    particleSize: randomSliderValue(particleSizeControl),
    particleSpeed: randomSliderValue(particleSpeedControl),
    particleBirthRate: randomSliderValue(particleBirthControl),
    particleDuration: randomSliderValue(particleDurationControl) * 1000,
    targetParticleCount: randomSliderValue(particleCountControl),
    gravityStrength: randomSliderValue(gravityStrengthControl),
    gravityDirection: Math.floor(Math.random() * 360),
    mousePull: randomBetween(0.025, 0.06)
  };
}

function randomContrastingSliderValue(control, referenceValue) {
  const min = Number(control.min);
  const max = Number(control.max);
  const step = Number(control.step);
  const stepCount = Math.round((max - min) / step);
  const precision = Math.max(
    (control.min.split(".")[1] || "").length,
    (control.step.split(".")[1] || "").length
  );
  const candidates = Array.from({ length: stepCount + 1 }, (_, index) => (
    Number((min + index * step).toFixed(precision))
  )).filter((value) => Math.abs(value - referenceValue) >= (max - min) * 0.25);

  return candidates[Math.floor(Math.random() * candidates.length)];
}

function createContrastingParticlePreset(reference) {
  const differentPalettes = palettes.filter((candidate) => candidate !== reference.palette);
  const differentDirections = Array.from({ length: 360 }, (_, degrees) => degrees)
    .filter((degrees) => {
      const difference = Math.abs(degrees - reference.gravityDirection);
      return Math.min(difference, 360 - difference) >= 90;
    });

  return {
    palette: differentPalettes[Math.floor(Math.random() * differentPalettes.length)],
    particleSize: randomContrastingSliderValue(particleSizeControl, reference.particleSize),
    particleSpeed: randomContrastingSliderValue(particleSpeedControl, reference.particleSpeed),
    particleBirthRate: randomContrastingSliderValue(particleBirthControl, reference.particleBirthRate),
    particleDuration: randomContrastingSliderValue(particleDurationControl, reference.particleDuration / 1000) * 1000,
    targetParticleCount: randomContrastingSliderValue(particleCountControl, reference.targetParticleCount),
    gravityStrength: randomContrastingSliderValue(gravityStrengthControl, reference.gravityStrength),
    gravityDirection: differentDirections[Math.floor(Math.random() * differentDirections.length)],
    mousePull: randomBetween(0.025, 0.06)
  };
}

function getAccentColor(index) {
  const accent = accentColors[index];
  return root.classList.contains("dark-mode") ? accent.dark : accent.light;
}

function updateAccentColor() {
  root.style.setProperty("--accent", getAccentColor(accentColorIndex));
  for (const cycle of sliderColorCycles) {
    cycle.slider.style.setProperty("--slider-accent", getAccentColor(cycle.sliderIndex));
    cycle.text.style.setProperty("--control-text-accent", getAccentColor(cycle.textIndex));
  }
}

function advanceAccentColor() {
  const offset = 1 + Math.floor(Math.random() * (accentColors.length - 1));
  accentColorIndex = (accentColorIndex + offset) % accentColors.length;
  updateAccentColor();
}

function getDifferentAccentIndex(currentIndex, excludedIndex = -1) {
  const options = accentColors
    .map((_, index) => index)
    .filter((index) => index !== currentIndex && index !== excludedIndex);
  return options[Math.floor(Math.random() * options.length)];
}

function scheduleControlColorChange(cycle, field) {
  window.setTimeout(() => {
    const indexKey = field === "slider" ? "sliderIndex" : "textIndex";
    const excludedKey = field === "slider" ? "textIndex" : "sliderIndex";
    const property = field === "slider" ? "--slider-accent" : "--control-text-accent";
    const element = field === "slider" ? cycle.slider : cycle.text;

    cycle[indexKey] = getDifferentAccentIndex(cycle[indexKey], cycle[excludedKey]);
    element.style.setProperty(property, getAccentColor(cycle[indexKey]));
    scheduleControlColorChange(cycle, field);
  }, randomBetween(1400, 3200));
}

function initializeSliderColorCycles() {
  for (const row of document.querySelectorAll(".control-row")) {
    const slider = row.querySelector('input[type="range"]');
    const text = row.querySelector(".control-label");
    const sliderIndex = Math.floor(Math.random() * accentColors.length);
    const cycle = {
      slider,
      text,
      sliderIndex,
      textIndex: getDifferentAccentIndex(sliderIndex)
    };

    sliderColorCycles.push(cycle);
    slider.style.setProperty("--slider-accent", getAccentColor(cycle.sliderIndex));
    text.style.setProperty("--control-text-accent", getAccentColor(cycle.textIndex));
    scheduleControlColorChange(cycle, "slider");
    scheduleControlColorChange(cycle, "text");
  }
}

function getAmbientParticleCount() {
  const minimumCount = width <= 768 ? 220 : 360;
  return Math.max(minimumCount, Math.min(1100, Math.round((width * height) / 2000)));
}

function updateControlValues() {
  particleSizeControl.value = String(particleSize);
  particleSizeValue.textContent = `${particleSize.toFixed(1)}×`;
  particleSpeedControl.value = String(particleSpeed);
  particleSpeedValue.textContent = `${particleSpeed.toFixed(1)}×`;
  particleBirthControl.value = String(particleBirthRate);
  particleBirthValue.textContent = String(particleBirthRate);
  particleDurationControl.value = String(particleDuration / 1000);
  const durationInSeconds = (particleDuration / 1000).toFixed(2).replace(/\.?0+$/, "");
  particleDurationValue.textContent = `${durationInSeconds} s`;
  particleCountControl.value = String(targetParticleCount);
  particleCountValue.textContent = String(targetParticleCount);
  gravityStrengthControl.value = String(gravityStrength);
  gravityStrengthValue.textContent = `${Math.round(gravityStrength * 100)}%`;

  for (const control of [
    particleSizeControl,
    particleSpeedControl,
    particleBirthControl,
    particleDurationControl,
    particleCountControl,
    gravityStrengthControl
  ]) {
    const min = Number(control.min);
    const max = Number(control.max);
    const progress = ((Number(control.value) - min) / (max - min)) * 100;
    control.style.setProperty("--range-progress", `${progress.toFixed(2)}%`);
  }
}

function updateGravityDirection(degrees) {
  const normalized = ((Math.round(degrees) % 360) + 360) % 360;
  gravityDirection = normalized * Math.PI / 180;
  const directionName = gravityDirectionNames[Math.round(normalized / 45) % gravityDirectionNames.length];

  gravityDial.style.setProperty("--gravity-x", `${50 + Math.cos(gravityDirection) * 29}%`);
  gravityDial.style.setProperty("--gravity-y", `${50 + Math.sin(gravityDirection) * 29}%`);
  gravityDial.setAttribute("aria-valuenow", String(normalized));
  gravityDial.setAttribute("aria-valuetext", `${directionName}, ${normalized} grados`);
  gravityDirectionValue.textContent = `${normalized}°`;
}

function setGravityDirectionFromPointer(event) {
  const bounds = gravityDial.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const degrees = Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180 / Math.PI;
  updateGravityDirection(degrees);
}

function setControlsOpen(isOpen) {
  controlsPanel.hidden = !isOpen;
  controlsToggle.setAttribute("aria-expanded", String(isOpen));
  controlsToggle.setAttribute("aria-label", isOpen ? "Cerrar controles de partículas" : "Abrir controles de partículas");
  if (!isOpen) controlsToggle.focus();
}

function hexToRgb(hex) {
  return [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16));
}

function createColorState() {
  const colorIndex = Math.floor(Math.random() * palette.length);
  const currentColor = hexToRgb(palette[colorIndex]);
  return {
    color: palette[colorIndex],
    colorIndex,
    colorTimer: randomBetween(400, 1300),
    colorFade: 1,
    colorFrom: currentColor,
    colorTo: currentColor,
    currentColor
  };
}

function transitionParticleColor(particle, colorIndex) {
  particle.colorIndex = colorIndex;
  particle.colorFrom = particle.currentColor;
  particle.colorTo = hexToRgb(palette[colorIndex]);
  particle.colorFade = 0;
}

function updateParticleColor(particle, delta) {
  if (particle.colorFade < 1) {
    particle.colorFade = Math.min(1, particle.colorFade + delta / 500);
    const progress = particle.colorFade;
    particle.currentColor = particle.colorFrom.map((channel, index) => (
      channel + (particle.colorTo[index] - channel) * progress
    ));
    particle.color = `rgb(${particle.currentColor.map(Math.round).join(",")})`;
    return;
  }

  particle.colorTimer -= delta;
  if (particle.colorTimer <= 0) {
    const nextColorIndex = (particle.colorIndex + 1) % palette.length;
    transitionParticleColor(particle, nextColorIndex);
    particle.colorTimer = randomBetween(500, 1000);
  }
}

function getGradientColor(colors, timestamp, offset) {
  const phase = ((timestamp / 12000 + offset) % 1) * colors.length;
  const colorIndex = Math.floor(phase);
  const progress = phase - colorIndex;
  const from = hexToRgb(colors[colorIndex]);
  const to = hexToRgb(colors[(colorIndex + 1) % colors.length]);
  return from.map((channel, index) => Math.round(channel + (to[index] - channel) * progress));
}

function drawLiquidShape(centerX, centerY, radius, phase) {
  for (let index = 0; index < liquidPointCount; index += 1) {
    const angle = (index / liquidPointCount) * Math.PI * 2;
    const wave = 1
      + Math.sin(angle * 3 + phase) * 0.14
      + Math.cos(angle * 2 - phase * 0.7) * 0.09
      + Math.sin(angle * 5 + phase * 0.4) * 0.065
      + Math.cos(angle * 8 - phase * 0.55) * 0.04
      + Math.sin(angle * 11 + phase * 0.3) * 0.025
      + Math.cos(angle * 14 - phase * 0.25) * 0.02
      + Math.sin(angle * 17 + phase * 0.18) * 0.012;
    const pointIndex = index * 2;
    liquidPoints[pointIndex] = centerX + Math.cos(angle) * radius * wave;
    liquidPoints[pointIndex + 1] = centerY + Math.sin(angle) * radius * wave;
  }

  liquidContext.beginPath();
  const lastPointIndex = (liquidPointCount - 1) * 2;
  liquidContext.moveTo(
    (liquidPoints[lastPointIndex] + liquidPoints[0]) / 2,
    (liquidPoints[lastPointIndex + 1] + liquidPoints[1]) / 2
  );
  for (let index = 0; index < liquidPointCount; index += 1) {
    const pointIndex = index * 2;
    const nextPointIndex = ((index + 1) % liquidPointCount) * 2;
    liquidContext.quadraticCurveTo(
      liquidPoints[pointIndex],
      liquidPoints[pointIndex + 1],
      (liquidPoints[pointIndex] + liquidPoints[nextPointIndex]) / 2,
      (liquidPoints[pointIndex + 1] + liquidPoints[nextPointIndex + 1]) / 2
    );
  }
  liquidContext.closePath();
  liquidContext.fill();
}

function drawLiquidBackground(timestamp) {
  liquidContext.clearRect(0, 0, width, height);
  const isDark = root.classList.contains("dark-mode");
  const colors = isDark
    ? ["#000000", "#315bff", "#ff35c8"]
    : ["#00e5ff", "#ff35c8", "#ffffff"];
  const time = timestamp / 1000;
  const blobs = [
    { x: 0.25 + Math.sin(time * 0.2) * 0.14, y: 0.32 + Math.cos(time * 0.17) * 0.12, radius: 0.3 },
    { x: 0.72 + Math.cos(time * 0.16 + 1) * 0.14, y: 0.54 + Math.sin(time * 0.2 + 1) * 0.14, radius: 0.32 },
    { x: 0.48 + Math.sin(time * 0.18 + 2) * 0.16, y: 0.8 + Math.cos(time * 0.15 + 2) * 0.1, radius: 0.29 }
  ];

  blobs.forEach((blob, index) => {
    const [red, green, blue] = getGradientColor(colors, timestamp, index / blobs.length);
    liquidContext.fillStyle = `rgb(${red}, ${green}, ${blue})`;
    liquidContext.globalAlpha = 0.72;
    drawLiquidShape(
      width * blob.x,
      height * blob.y,
      Math.max(width, height) * blob.radius,
      time * 0.55 + index * 2
    );
  });
  liquidContext.globalAlpha = 1;
}

function createParticle(x = randomBetween(0, width), y = randomBetween(0, height), burstPower = 0) {
  const angle = randomBetween(0, Math.PI * 2);
  const depth = Math.random();
  const depthSpeed = 0.7 + depth * 1.8;
  const speed = burstPower
    ? randomBetween(1.4, 5.2) * (0.7 + depth * 0.6)
    : randomBetween(0.18, 0.42) * depthSpeed;
  const life = burstPower ? randomBetween(particleDuration * 0.65, particleDuration) : Infinity;
  return {
    x,
    y,
    size: 2 + depth * 6,
    depth,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    ...createColorState(),
    alpha: 0.55 + depth * 0.45,
    burst: burstPower,
    transient: Boolean(burstPower),
    life,
    maxLife: life
  };
}

function createMouseParticle(x, y, movementX, movementY) {
  const angle = randomBetween(0, Math.PI * 2);
  const depth = Math.random();
  const depthSpeed = 0.7 + depth * 1.2;
  const speed = randomBetween(0.25, 1.15) * depthSpeed;
  const life = randomBetween(particleDuration * 0.9, particleDuration * 1.6);
  return {
    x,
    y,
    size: 2 + depth * 6,
    depth,
    vx: Math.cos(angle) * speed - movementX * 0.018 * depthSpeed,
    vy: Math.sin(angle) * speed - movementY * 0.018 * depthSpeed,
    ...createColorState(),
    alpha: 1,
    transient: true,
    trail: true,
    life,
    maxLife: life
  };
}

function syncParticleCount() {
  let ambientCount = 0;
  for (const particle of particles) {
    if (!particle.transient) ambientCount += 1;
  }
  while (ambientCount < targetParticleCount) {
    particles.push(createParticle());
    ambientCount += 1;
  }
  while (ambientCount > targetParticleCount) {
    let index = particles.length - 1;
    while (index >= 0 && particles[index].transient) index -= 1;
    if (index < 0) break;
    particles.splice(index, 1);
    ambientCount -= 1;
  }
}

function resizeCanvas() {
  width = window.innerWidth;
  height = window.innerHeight;
  const maxPixelRatio = width <= 768 ? 1.25 : 1.75;
  pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  const liquidPixelRatio = Math.min(pixelRatio, 1);
  liquidCanvas.width = Math.round(width * liquidPixelRatio);
  liquidCanvas.height = Math.round(height * liquidPixelRatio);
  liquidContext.setTransform(liquidPixelRatio, 0, 0, liquidPixelRatio, 0, 0);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  if (!particleCountCustomized) targetParticleCount = getAmbientParticleCount();
  syncParticleCount();
  updateControlValues();
}

function makeTitleInteractive() {
  const text = title.textContent.trim();
  title.setAttribute("aria-label", text);
  title.replaceChildren();

  for (const character of text) {
    if (character === " ") {
      const gap = document.createElement("span");
      gap.className = "name-space";
      gap.setAttribute("aria-hidden", "true");
      title.append(gap);
      continue;
    }

    const wrapper = document.createElement("span");
    wrapper.className = "name-letter-wrap";

    const letter = document.createElement("button");
    letter.className = "name-letter";
    letter.type = "button";
    letter.textContent = character;
    letter.setAttribute("aria-label", `Letra ${character}`);
    letter.dataset.letter = character;
    letterParticlePresets.set(letter, createParticlePreset());
    letter.addEventListener("click", handleLetterClick);

    const tint = document.createElement("span");
    tint.className = "name-letter-tint";
    tint.setAttribute("aria-hidden", "true");
    tint.textContent = character;

    const flash = document.createElement("span");
    flash.className = "name-letter-flash";
    flash.setAttribute("aria-hidden", "true");
    flash.textContent = character;
    flash.addEventListener("animationend", () => wrapper.classList.remove("is-flashing"));

    wrapper.append(letter, tint, flash);
    title.append(wrapper);
  }

  const compactTitle = text.replace(/\s/g, "");
  const letters = [...title.querySelectorAll(".name-letter")];
  const bustaAIndex = compactTitle.indexOf("Busta") + "Busta".indexOf("a");
  const mIndex = compactTitle.indexOf("BustaRamos") + "BustaRamos".indexOf("m");
  const bustaAPreset = letterParticlePresets.get(letters[bustaAIndex]);
  letterParticlePresets.set(letters[mIndex], createContrastingParticlePreset(bustaAPreset));

  updateTitlePalette();
}

function updateTitlePalette() {
  const titlePalette = root.classList.contains("dark-mode")
    ? darkTitlePalettes[palettes.indexOf(palette)]
    : palette;
  title.querySelectorAll(".name-letter").forEach((letter, index) => {
    letter.style.setProperty("--letter-color", titlePalette[index % titlePalette.length]);
  });
}

function handleLetterClick(event) {
  const letter = event.currentTarget;
  const wrapper = letter.parentElement;
  const preset = letterParticlePresets.get(letter);
  letter.classList.remove("animate-glitch");
  void letter.offsetWidth;
  letter.classList.add("animate-glitch");
  letter.addEventListener("animationend", () => letter.classList.remove("animate-glitch"), { once: true });
  wrapper.classList.remove("is-flashing");
  void wrapper.offsetWidth;
  wrapper.classList.add("is-flashing");

  palette = preset.palette;
  updateTitlePalette();
  particleSize = preset.particleSize;
  particleSpeed = preset.particleSpeed;
  particleBirthRate = preset.particleBirthRate;
  particleDuration = preset.particleDuration;
  mousePull = preset.mousePull;
  targetParticleCount = preset.targetParticleCount;
  particleCountCustomized = true;
  gravityStrength = preset.gravityStrength;
  updateGravityDirection(preset.gravityDirection);
  for (const particle of particles) {
    transitionParticleColor(particle, Math.floor(Math.random() * palette.length));
    particle.colorTimer = randomBetween(400, 1300);
  }
  syncParticleCount();
  updateControlValues();
}

function createBoom(x, y) {
  bursts.push({ x, y, startedAt: performance.now() });
  for (let index = 0; index < 38; index += 1) {
    particles.push(createParticle(x, y, 1));
  }
}

function emitMouseParticles(delta) {
  const isMoving = pointer.active && performance.now() - pointer.lastMoveAt < 120;
  if (!isMoving || particleBirthRate === 0) {
    birthAccumulator = 0;
    pointer.movementX = 0;
    pointer.movementY = 0;
    return;
  }

  birthAccumulator += particleBirthRate * Math.min(delta, 50) / 1000;
  const particleCount = Math.floor(birthAccumulator);
  birthAccumulator -= particleCount;

  if (particleCount > 0) {
    const movementMagnitude = Math.hypot(pointer.movementX, pointer.movementY);
    const movementScale = movementMagnitude > 16 ? 16 / movementMagnitude : 1;
    for (let index = 0; index < particleCount; index += 1) {
      particles.push(createMouseParticle(
        pointer.x,
        pointer.y,
        pointer.movementX * movementScale,
        pointer.movementY * movementScale
      ));
    }
    pointer.movementX = 0;
    pointer.movementY = 0;
  }
}

function updateParticles(delta) {
  const frameScale = Math.min(delta / 16.67, 2);
  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    updateParticleColor(particle, delta);
    if (gravityStrength > 0) {
      const gravityForce = gravityStrength * 0.012 * frameScale * (0.6 + particle.depth * 1.4);
      particle.vx += Math.cos(gravityDirection) * gravityForce;
      particle.vy += Math.sin(gravityDirection) * gravityForce;
    }

    if (particle.burst) {
      particle.life -= delta;
      particle.alpha = Math.max(0, particle.life / particle.maxLife);
      if (particle.life <= 0) {
        particles.splice(index, 1);
        continue;
      }
      particle.vx *= 0.985;
      particle.vy *= 0.985;
    } else if (particle.trail) {
      particle.life -= delta;
      particle.alpha = Math.max(0, particle.life / particle.maxLife);
      if (particle.life <= 0) {
        particles.splice(index, 1);
        continue;
      }
      particle.vx *= 0.975;
      particle.vy *= 0.975;
    } else {
      particle.vx += randomBetween(-0.004, 0.004) * frameScale;
      particle.vy += randomBetween(-0.004, 0.004) * frameScale;
      if (pointer.active) {
        const dx = pointer.x - particle.x;
        const dy = pointer.y - particle.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 1 && distance < 320) {
          const force = (1 - distance / 320) * mousePull * (0.6 + particle.depth * 1.4) * frameScale;
          particle.vx += (dx / distance) * force;
          particle.vy += (dy / distance) * force;
        }
      }
      particle.vx *= 0.998;
      particle.vy *= 0.998;
      const maxSpeed = (0.45 + particle.depth * 2.35) * particleSpeed;
      const speed = Math.hypot(particle.vx, particle.vy);
      if (speed > maxSpeed) {
        particle.vx = (particle.vx / speed) * maxSpeed;
        particle.vy = (particle.vy / speed) * maxSpeed;
      }
    }

    particle.x += particle.vx * particleSpeed * frameScale;
    particle.y += particle.vy * particleSpeed * frameScale;

    if (particle.x < -cellSize) particle.x = width + cellSize;
    if (particle.x > width + cellSize) particle.x = -cellSize;
    if (particle.y < -cellSize) particle.y = height + cellSize;
    if (particle.y > height + cellSize) particle.y = -cellSize;
  }
}

function updateCamera(delta) {
  if (!pointer.active && Math.abs(camera.x) < 0.01 && Math.abs(camera.y) < 0.01) {
    camera.x = 0;
    camera.y = 0;
    if (renderedCamera.x !== 0 || renderedCamera.y !== 0) {
      renderedCamera.x = 0;
      renderedCamera.y = 0;
      root.style.setProperty("--hero-shift-x", "0px");
      root.style.setProperty("--hero-shift-y", "0px");
      root.style.setProperty("--background-shift-x", "0px");
      root.style.setProperty("--background-shift-y", "0px");
    }
    return;
  }

  const targetX = pointer.active ? -(pointer.x / width - 0.5) * 36 : 0;
  const targetY = pointer.active ? -(pointer.y / height - 0.5) * 36 : 0;
  const smoothing = 1 - Math.exp(-delta / 90);
  camera.x += (targetX - camera.x) * smoothing;
  camera.y += (targetY - camera.y) * smoothing;

  if (Math.abs(camera.x - renderedCamera.x) < 0.05 && Math.abs(camera.y - renderedCamera.y) < 0.05) return;
  renderedCamera.x = camera.x;
  renderedCamera.y = camera.y;
  root.style.setProperty("--hero-shift-x", `${camera.x}px`);
  root.style.setProperty("--hero-shift-y", `${camera.y}px`);
  root.style.setProperty("--background-shift-x", `${camera.x * 0.22}px`);
  root.style.setProperty("--background-shift-y", `${camera.y * 0.22}px`);
}

function moveTitleToCenter(initialTop) {
  window.requestAnimationFrame(() => {
    const movementY = initialTop - title.getBoundingClientRect().top;
    if (Math.abs(movementY) < 1) return;

    const letterWrappers = [...title.querySelectorAll(".name-letter-wrap")];
    const durations = letterWrappers.map(() => Math.round(randomBetween(300, 1200)));
    for (const wrapper of letterWrappers) {
      wrapper.style.transition = "none";
      wrapper.style.transform = `translateY(${movementY}px)`;
      wrapper.style.willChange = "transform";
    }
    void title.offsetHeight;

    letterWrappers.forEach((wrapper, index) => {
      wrapper.style.transition = `transform ${durations[index]}ms ease`;
      wrapper.addEventListener("transitionend", (event) => {
        if (event.propertyName !== "transform") return;
        wrapper.style.removeProperty("transform");
        wrapper.style.removeProperty("transition");
        wrapper.style.removeProperty("will-change");
      }, { once: true });
    });

    window.requestAnimationFrame(() => {
      for (const wrapper of letterWrappers) {
        wrapper.style.transform = "translateY(0px)";
      }
    });
  });
}

function drawFrame(timestamp) {
  animationFrameId = null;
  const delta = lastFrame ? timestamp - lastFrame : 16.67;
  lastFrame = timestamp;
  updateCamera(delta);
  context.clearRect(0, 0, width, height);
  if (!lastLiquidFrame || timestamp - lastLiquidFrame >= 1000 / 30) {
    drawLiquidBackground(timestamp);
    lastLiquidFrame = timestamp;
  }
  emitMouseParticles(delta);
  updateParticles(delta);

  for (const particle of particles) {
    context.globalAlpha = particle.alpha;
    context.fillStyle = particle.color;
    const x = Math.round(particle.x / cellSize) * cellSize;
    const y = Math.round(particle.y / cellSize) * cellSize;
    const size = particle.size * particleSize;
    context.fillRect(x, y, size, size);
  }

  for (let index = bursts.length - 1; index >= 0; index -= 1) {
    const burst = bursts[index];
    const progress = (timestamp - burst.startedAt) / 400;
    if (progress >= 1) {
      bursts.splice(index, 1);
      continue;
    }
    const eased = 1 - (1 - progress) ** 3;
    context.globalAlpha = 1 - progress;
    context.strokeStyle = palette[3];
    context.lineWidth = Math.max(1, cellSize * (1 - progress * 0.65));
    context.beginPath();
    context.arc(burst.x, burst.y, 8 + eased * 145, 0, Math.PI * 2);
    context.stroke();
  }
  context.globalAlpha = 1;
  if (!document.hidden) animationFrameId = window.requestAnimationFrame(drawFrame);
}

makeTitleInteractive();
updateGravityDirection(90);
resizeCanvas();
window.addEventListener("resize", () => {
  if (resizeFrameId !== null) return;
  resizeFrameId = window.requestAnimationFrame(() => {
    resizeFrameId = null;
    resizeCanvas();
  });
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    lastFrame = 0;
    lastLiquidFrame = 0;
    return;
  }
  if (animationFrameId === null) animationFrameId = window.requestAnimationFrame(drawFrame);
});
window.addEventListener("pointermove", (event) => {
  if (event.target instanceof Element && event.target.closest(".particle-controls, .controls-toggle, .theme-toggle")) {
    pointer.active = false;
    pointer.movementX = 0;
    pointer.movementY = 0;
    return;
  }

  const movementX = pointer.active ? event.clientX - pointer.x : 0;
  const movementY = pointer.active ? event.clientY - pointer.y : 0;
  pointer.movementX += movementX;
  pointer.movementY += movementY;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
  pointer.lastMoveAt = performance.now();
});
window.addEventListener("pointerleave", () => {
  pointer.active = false;
  pointer.movementX = 0;
  pointer.movementY = 0;
});
window.addEventListener("click", () => {
  const initialTitleTop = title.getBoundingClientRect().top;
  for (const text of textsToHide) {
    text.classList.add("is-hidden");
  }
  window.setTimeout(() => {
    for (const text of textsToHide) {
      text.hidden = true;
    }
    moveTitleToCenter(initialTitleTop);
  }, 250);
}, { once: true });
window.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest(".name-letter, .icon-button, .particle-controls, .social-links a")) return;
  createBoom(event.clientX, event.clientY);
});
themeButton.addEventListener("click", () => {
  const isDark = root.classList.toggle("dark-mode");
  updateTitlePalette();
  updateAccentColor();
  themeButton.setAttribute("aria-pressed", String(isDark));
  themeButton.setAttribute("aria-label", isDark ? "Activar modo claro" : "Activar modo oscuro");
});

controlsToggle.addEventListener("click", () => {
  setControlsOpen(controlsPanel.hidden);
});
controlsClose.addEventListener("click", () => setControlsOpen(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !controlsPanel.hidden) setControlsOpen(false);
});

particleSizeControl.addEventListener("input", () => {
  particleSize = Number(particleSizeControl.value);
  updateControlValues();
});
particleSpeedControl.addEventListener("input", () => {
  particleSpeed = Number(particleSpeedControl.value);
  updateControlValues();
});
particleBirthControl.addEventListener("input", () => {
  particleBirthRate = Number(particleBirthControl.value);
  updateControlValues();
});
particleDurationControl.addEventListener("input", () => {
  particleDuration = Number(particleDurationControl.value) * 1000;
  updateControlValues();
});
particleCountControl.addEventListener("input", () => {
  targetParticleCount = Number(particleCountControl.value);
  particleCountCustomized = true;
  syncParticleCount();
  updateControlValues();
});
gravityStrengthControl.addEventListener("input", () => {
  gravityStrength = Number(gravityStrengthControl.value);
  updateControlValues();
});

gravityDial.addEventListener("pointerdown", (event) => {
  gravityDial.setPointerCapture(event.pointerId);
  setGravityDirectionFromPointer(event);
});
gravityDial.addEventListener("pointermove", (event) => {
  if (gravityDial.hasPointerCapture(event.pointerId)) setGravityDirectionFromPointer(event);
});
gravityDial.addEventListener("keydown", (event) => {
  const angle = Number(gravityDial.getAttribute("aria-valuenow"));
  const step = event.shiftKey ? 45 : 15;
  let nextAngle;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") nextAngle = angle + step;
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextAngle = angle - step;
  else if (event.key === "Home") nextAngle = 0;
  else if (event.key === "End") nextAngle = 315;
  else return;
  event.preventDefault();
  updateGravityDirection(nextAngle);
});

updateAccentColor();
initializeSliderColorCycles();
window.setInterval(advanceAccentColor, 2100);
if (!document.hidden) animationFrameId = window.requestAnimationFrame(drawFrame);
