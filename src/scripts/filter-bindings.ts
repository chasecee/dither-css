export const ids = [
  "freq",
  "noise-fisheye",
  "bands",
  "band-overlap",
  "band-curve",
  "oct",
  "seed-r",
  "seed-g",
  "seed-b",
  "levels",
  "k1",
  "k2",
  "k3",
  "k4",
  "speed",
  "anim-frame-count",
  "anim-offset",
] as const;

export const defaults = {
  freq: "0.53",
  "noise-fisheye": "0",
  bands: "2",
  "band-overlap": "0.8",
  "band-curve": "2",
  oct: "2",
  "seed-r": "89",
  "seed-g": "89",
  "seed-b": "89",
  levels: "6",
  k1: "0.95",
  k2: "0.65",
  k3: "0.40",
  k4: "0",
  speed: "8",
  "anim-frame-count": "2",
  "anim-offset": "0.01",
  "noise-type": "fractal",
  "noise-scale": "screen",
} as const;

type ElementMap = {
  getInput(id: string): HTMLInputElement;
  getReferenceImage(): HTMLImageElement;
};

type ChannelKey = "gray" | "rgbR" | "rgbG" | "rgbB";

type FilterBindings = {
  turbsFract: Record<ChannelKey, SVGFETurbulenceElement>;
  turbsElec: Record<ChannelKey, SVGFETurbulenceElement>;
  turbsFractHi: Record<ChannelKey, SVGFETurbulenceElement>;
  turbsElecHi: Record<ChannelKey, SVGFETurbulenceElement>;
  noiseMixes: SVGFECompositeElement[];
  noiseMixesHi: SVGFECompositeElement[];
  fisheyeMasks: SVGFEColorMatrixElement[];
  radialMaskImages: SVGFEImageElement[];
  comps: Record<ChannelKey, SVGFECompositeElement>;
  qfuncs: SVGElement[];
};

const mustById = <T extends Element>(id: string, ctor: { new (): T }): T => {
  const el = document.getElementById(id);
  if (!(el instanceof ctor)) {
    throw new Error(`Missing or invalid element: ${id}`);
  }
  return el;
};

export const selectedNoiseIsTurbulence = (): boolean => {
  const el = document.querySelector<HTMLInputElement>('input[name="noise-type"]:checked');
  return !!el && el.value === "turbulence";
};

export const selectedNoiseScale = (): "screen" | "width" => {
  const el = document.querySelector<HTMLInputElement>('input[name="noise-scale"]:checked');
  return el?.value === "width" ? "width" : "screen";
};

export const createBindings = (): FilterBindings => {
  const turbsFract = {
    gray: mustById("g-turb-fract", SVGFETurbulenceElement),
    rgbR: mustById("r-turb-fract", SVGFETurbulenceElement),
    rgbG: mustById("rgb-g-turb-fract", SVGFETurbulenceElement),
    rgbB: mustById("b-turb-fract", SVGFETurbulenceElement),
  };
  const turbsElec = {
    gray: mustById("g-turb-elec", SVGFETurbulenceElement),
    rgbR: mustById("r-turb-elec", SVGFETurbulenceElement),
    rgbG: mustById("rgb-g-turb-elec", SVGFETurbulenceElement),
    rgbB: mustById("b-turb-elec", SVGFETurbulenceElement),
  };
  const turbsFractHi = {
    gray: mustById("g-turb-fract-hi", SVGFETurbulenceElement),
    rgbR: mustById("r-turb-fract-hi", SVGFETurbulenceElement),
    rgbG: mustById("rgb-g-turb-fract-hi", SVGFETurbulenceElement),
    rgbB: mustById("b-turb-fract-hi", SVGFETurbulenceElement),
  };
  const turbsElecHi = {
    gray: mustById("g-turb-elec-hi", SVGFETurbulenceElement),
    rgbR: mustById("r-turb-elec-hi", SVGFETurbulenceElement),
    rgbG: mustById("rgb-g-turb-elec-hi", SVGFETurbulenceElement),
    rgbB: mustById("b-turb-elec-hi", SVGFETurbulenceElement),
  };
  const noiseMixes = [
    mustById("g-noise-mix", SVGFECompositeElement),
    mustById("r-noise-mix", SVGFECompositeElement),
    mustById("rgb-g-noise-mix", SVGFECompositeElement),
    mustById("b-noise-mix", SVGFECompositeElement),
  ];
  const noiseMixesHi = [
    mustById("g-noise-mix-hi", SVGFECompositeElement),
    mustById("r-noise-mix-hi", SVGFECompositeElement),
    mustById("rgb-g-noise-mix-hi", SVGFECompositeElement),
    mustById("b-noise-mix-hi", SVGFECompositeElement),
  ];
  const fisheyeMasks = [
    mustById("g-fisheye-mask", SVGFEColorMatrixElement),
    mustById("rgb-fisheye-mask", SVGFEColorMatrixElement),
  ];
  const radialMaskImages = [
    mustById("g-radial-img", SVGFEImageElement),
    mustById("rgb-radial-img", SVGFEImageElement),
  ];
  const comps = {
    gray: mustById("g-comp", SVGFECompositeElement),
    rgbR: mustById("r-comp", SVGFECompositeElement),
    rgbG: mustById("rgb-g-comp", SVGFECompositeElement),
    rgbB: mustById("b-comp", SVGFECompositeElement),
  };
  const qfuncs = Array.from(document.querySelectorAll<SVGElement>(".qfunc"));
  return {
    turbsFract,
    turbsElec,
    turbsFractHi,
    turbsElecHi,
    noiseMixes,
    noiseMixesHi,
    fisheyeMasks,
    radialMaskImages,
    comps,
    qfuncs,
  };
};

const quantTable = (n: number): string =>
  Array.from({ length: n }, (_, i) => (i / (n - 1)).toFixed(4)).join(" ");

const fmt = (id: string, value: string): string => {
  if (
    id === "oct" ||
    id === "speed" ||
    id === "levels" ||
    id === "anim-frame-count" ||
    id === "bands" ||
    id.startsWith("seed-")
  ) {
    return value;
  }
  if (id === "noise-fisheye" || id === "band-overlap" || id === "band-curve") {
    return Number.parseFloat(value).toFixed(2);
  }
  if (id === "freq" && selectedNoiseScale() === "width") {
    return value;
  }
  return Number.parseFloat(value).toFixed(2);
};

const LOW_FREQ_FACTOR_AT_MAX = 0.4;
const HIGH_FREQ_FACTOR_AT_MAX = 2.5;

const fisheyeMaskMatrix = (amount: number): string => {
  const a = amount.toFixed(4);
  return `${a} 0 0 0 0  ${a} 0 0 0 0  ${a} 0 0 0 0  ${a} 0 0 0 0`;
};

const zoneColor = (i: number, total: number): string => {
  const v = total <= 1 ? 0 : Math.round((255 * i) / (total - 1));
  return `rgb(${v},${v},${v})`;
};

const buildRadialMaskHref = (bands: number, overlap: number, curve: number): string => {
  const halfTrans = (overlap * 0.5) / bands;
  const apply = (t: number): number => {
    const clamped = Math.max(0, Math.min(1, t));
    return Math.pow(clamped, 1 / curve);
  };
  const stops: string[] = [];
  stops.push(`<stop offset='0' stop-color='${zoneColor(0, bands)}'/>`);
  for (let i = 1; i < bands; i++) {
    const t = i / bands;
    const off1 = apply(t - halfTrans).toFixed(4);
    const off2 = apply(t + halfTrans).toFixed(4);
    stops.push(`<stop offset='${off1}' stop-color='${zoneColor(i - 1, bands)}'/>`);
    stops.push(`<stop offset='${off2}' stop-color='${zoneColor(i, bands)}'/>`);
  }
  stops.push(`<stop offset='1' stop-color='${zoneColor(bands - 1, bands)}'/>`);
  return (
    "data:image/svg+xml;utf8," +
    "<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100' preserveAspectRatio='none'>" +
    "<radialGradient id='r' cx='50%' cy='50%' r='90%'>" +
    stops.join("") +
    "</radialGradient>" +
    "<rect width='100' height='100' fill='url(%23r)'/>" +
    "</svg>"
  );
};

export const createUpdate = (elements: ElementMap, bindings: FilterBindings) => {
  return () => {
    const sliderFreq = Number.parseFloat(elements.getInput("freq").value);
    const refImg = elements.getReferenceImage();
    const renderedWidth = Math.round(refImg.getBoundingClientRect().width);
    const refWidth = Math.max(1, renderedWidth || refImg.clientWidth || refImg.naturalWidth || 1);
    const freq = selectedNoiseScale() === "width" ? sliderFreq / Math.max(1, refWidth) : sliderFreq;
    const fisheye = Number.parseFloat(elements.getInput("noise-fisheye").value);
    const oct = elements.getInput("oct").value;
    const k1 = elements.getInput("k1").value;
    const k2 = elements.getInput("k2").value;
    const k3 = elements.getInput("k3").value;
    const k4 = elements.getInput("k4").value;
    const lowFactor = 1 + (LOW_FREQ_FACTOR_AT_MAX - 1) * fisheye;
    const highFactor = 1 + (HIGH_FREQ_FACTOR_AT_MAX - 1) * fisheye;
    const fLowStr = (freq * lowFactor).toFixed(4);
    const fHiStr = (freq * highFactor).toFixed(4);
    const useTurb = selectedNoiseIsTurbulence();

    Object.values(bindings.turbsFract).forEach((el) => {
      el.setAttribute("baseFrequency", fLowStr);
      el.setAttribute("numOctaves", oct);
    });
    Object.values(bindings.turbsElec).forEach((el) => {
      el.setAttribute("baseFrequency", fLowStr);
      el.setAttribute("numOctaves", oct);
    });
    Object.values(bindings.turbsFractHi).forEach((el) => {
      el.setAttribute("baseFrequency", fHiStr);
      el.setAttribute("numOctaves", oct);
    });
    Object.values(bindings.turbsElecHi).forEach((el) => {
      el.setAttribute("baseFrequency", fHiStr);
      el.setAttribute("numOctaves", oct);
    });

    const setSeeds = (key: ChannelKey, seedId: string) => {
      const seed = elements.getInput(seedId).value;
      bindings.turbsFract[key].setAttribute("seed", seed);
      bindings.turbsElec[key].setAttribute("seed", seed);
      bindings.turbsFractHi[key].setAttribute("seed", seed);
      bindings.turbsElecHi[key].setAttribute("seed", seed);
    };
    setSeeds("gray", "seed-r");
    setSeeds("rgbR", "seed-r");
    setSeeds("rgbG", "seed-g");
    setSeeds("rgbB", "seed-b");

    const k2Mix = useTurb ? "0" : "1";
    const k3Mix = useTurb ? "1" : "0";
    bindings.noiseMixes.forEach((el) => {
      el.setAttribute("k1", "0");
      el.setAttribute("k2", k2Mix);
      el.setAttribute("k3", k3Mix);
      el.setAttribute("k4", "0");
    });
    bindings.noiseMixesHi.forEach((el) => {
      el.setAttribute("k1", "0");
      el.setAttribute("k2", k2Mix);
      el.setAttribute("k3", k3Mix);
      el.setAttribute("k4", "0");
    });

    const maskValues = fisheyeMaskMatrix(fisheye);
    bindings.fisheyeMasks.forEach((el) => {
      el.setAttribute("values", maskValues);
    });

    const bands = Math.max(2, Math.min(16, Number.parseInt(elements.getInput("bands").value, 10)));
    const overlap = Math.max(0, Math.min(1, Number.parseFloat(elements.getInput("band-overlap").value)));
    const curve = Math.max(0.1, Number.parseFloat(elements.getInput("band-curve").value));
    const href = buildRadialMaskHref(bands, overlap, curve);
    bindings.radialMaskImages.forEach((el) => {
      if (el.getAttribute("href") !== href) {
        el.setAttribute("href", href);
      }
    });

    Object.values(bindings.comps).forEach((el) => {
      el.setAttribute("k1", k1);
      el.setAttribute("k2", k2);
      el.setAttribute("k3", k3);
      el.setAttribute("k4", k4);
    });

    const table = quantTable(Number.parseInt(elements.getInput("levels").value, 10));
    bindings.qfuncs.forEach((el) => el.setAttribute("tableValues", table));

    ids.forEach((id) => {
      const out = document.querySelector<HTMLElement>(`.val[data-for="${id}"]`);
      if (out) {
        out.textContent = fmt(id, elements.getInput(id).value);
      }
    });
  };
};
