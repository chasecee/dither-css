import { createAnimationController } from "./animation";
import { createBindings, createUpdate, defaults, ids } from "./filter-bindings";
import { createImageSource } from "./image-source";

const byId = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing element: ${id}`);
  }
  return el;
};

const getInput = (id: string): HTMLInputElement => {
  const el = byId(id);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`Expected input: ${id}`);
  }
  return el;
};

const getSelect = (id: string): HTMLSelectElement => {
  const el = byId(id);
  if (!(el instanceof HTMLSelectElement)) {
    throw new Error(`Expected select: ${id}`);
  }
  return el;
};

const getButton = (id: string): HTMLButtonElement => {
  const el = byId(id);
  if (!(el instanceof HTMLButtonElement)) {
    throw new Error(`Expected button: ${id}`);
  }
  return el;
};

const controls = byId("controls");
if (!(controls instanceof HTMLFormElement)) {
  throw new Error("Missing controls form");
}

const bindings = createBindings();
const refImage = byId("img-raw");
if (!(refImage instanceof HTMLImageElement)) {
  throw new Error("Missing reference image");
}
const update = createUpdate({ getInput, getReferenceImage: () => refImage }, bindings);
const imageSource = createImageSource({ getInput, getSelect });
const animation = createAnimationController(getInput, update);
const defaultWidthFrequency = "200";
let screenFrequency = defaults.freq;
let widthFrequency = defaultWidthFrequency;
let lastNoiseScale: "screen" | "width" | null = null;
const syncNoiseScaleInputs = () => {
  const mode = document.querySelector<HTMLInputElement>('input[name="noise-scale"]:checked')?.value === "width" ? "width" : "screen";
  const freq = getInput("freq");

  if (mode !== lastNoiseScale) {
    if (lastNoiseScale === "screen") {
      screenFrequency = freq.value;
    } else if (lastNoiseScale === "width") {
      widthFrequency = freq.value;
    }
  }

  if (mode === "width") {
    freq.min = "50";
    freq.max = "1000";
    freq.step = "1";
    if (mode !== lastNoiseScale) {
      const nextWidthFreq = Number.parseFloat(widthFrequency);
      const clampedWidthFreq = Number.isFinite(nextWidthFreq) ? Math.min(1000, Math.max(50, nextWidthFreq)) : 200;
      freq.value = String(clampedWidthFreq);
    }
  } else {
    freq.min = "0.01";
    freq.max = "2";
    freq.step = "0.01";
    if (mode !== lastNoiseScale) {
      freq.value = screenFrequency;
    }
  }

  lastNoiseScale = mode;
};

controls.addEventListener("submit", (event) => {
  event.preventDefault();
});
controls.addEventListener("input", update);

document.querySelectorAll<HTMLInputElement>('input[name="noise-type"]').forEach((el) => {
  el.addEventListener("change", update);
});
document.querySelectorAll<HTMLInputElement>('input[name="noise-scale"]').forEach((el) => {
  el.addEventListener("change", () => {
    syncNoiseScaleInputs();
    update();
  });
});
refImage.addEventListener("load", update);
window.addEventListener("resize", update);

getInput("animate").addEventListener("change", () => {
  if (getInput("animate").checked) {
    animation.startAnim();
  } else {
    animation.stopAnim();
  }
});

getInput("anim-frame-count").addEventListener("change", () => {
  if (getInput("animate").checked) {
    animation.startAnim();
  }
});

const reset = () => {
  animation.stopAnim();
  Object.entries(defaults).forEach(([id, value]) => {
    if (id === "noise-type" || id === "noise-scale") {
      return;
    }
    const target = byId(id);
    if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) {
      target.value = value;
    }
  });
  const noise = document.querySelector<HTMLInputElement>(
    `input[name="noise-type"][value="${defaults["noise-type"]}"]`
  );
  if (noise) {
    noise.checked = true;
  }
  const noiseScale = document.querySelector<HTMLInputElement>(
    `input[name="noise-scale"][value="${defaults["noise-scale"]}"]`
  );
  if (noiseScale) {
    noiseScale.checked = true;
  }
  screenFrequency = defaults.freq;
  widthFrequency = defaultWidthFrequency;
  lastNoiseScale = null;
  syncNoiseScaleInputs();
  getSelect("src").value = "images/beach.jpg";
  imageSource.loadBuiltin();
  getInput("animate").checked = true;
  update();
  if (getInput("animate").checked) {
    animation.startAnim();
  }
};

const randomSeeds = () => {
  getInput("seed-r").value = String(Math.floor(Math.random() * 100));
  getInput("seed-g").value = String(Math.floor(Math.random() * 100));
  getInput("seed-b").value = String(Math.floor(Math.random() * 100));
  animation.syncBaseToSeed();
  update();
};

getButton("btn-reset").addEventListener("click", reset);
getButton("btn-random-seeds").addEventListener("click", randomSeeds);
getButton("btn-new-session").addEventListener("click", imageSource.newSession);

imageSource.loadBuiltin();
syncNoiseScaleInputs();
ids.forEach((id) => {
  const out = document.querySelector<HTMLElement>(`.val[data-for="${id}"]`);
  if (out) {
    out.textContent = getInput(id).value;
  }
});
update();
if (getInput("animate").checked) {
  animation.startAnim();
}
