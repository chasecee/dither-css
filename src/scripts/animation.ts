type GetInput = (id: string) => HTMLInputElement;

type AnimationController = {
  startAnim: () => void;
  stopAnim: () => void;
  syncBaseToSeed: () => void;
};

type StepAnimState = {
  kind: "step";
  baseLo: number;
  idx: number;
  phase: number;
  last: number;
  n: number;
  raf?: number;
};

export const seedMod100 = (v: number | string): number => {
  let n = Math.round(Number(v)) % 100;
  if (n < 0) {
    n += 100;
  }
  return n;
};

export const seedsFromCanonicalBase = (canonical: number, offset: number): [number, number, number] => {
  const span = offset * 100;
  const base = seedMod100(canonical);
  return [base, seedMod100(base + span / 3), seedMod100(base + (2 * span) / 3)];
};

export const frameStep = (n: number, offset: number): number => {
  if (offset > 0.001) {
    return Math.max(1, Math.round((offset * 100) / Math.max(n - 1, 1)));
  }
  return Math.max(1, Math.floor(100 / n));
};

export const createAnimationController = (getInput: GetInput, update: () => void): AnimationController => {
  let anim: StepAnimState | null = null;

  const stopAnim = () => {
    if (anim?.raf) {
      cancelAnimationFrame(anim.raf);
    }
    anim = null;
  };

  const tick = (now: number) => {
    if (!anim || anim.kind !== "step") {
      return;
    }
    const dt = Math.min(0.1, (now - anim.last) / 1000);
    anim.last = now;
    const speed = Number.parseFloat(getInput("speed").value);
    const nextCount = Math.min(64, Math.max(2, Number.parseInt(getInput("anim-frame-count").value, 10)));
    anim.n = nextCount;
    anim.idx %= nextCount;

    const fullCycle = 14 / Math.max(1, speed);
    const minFlip = 0.012;
    let flipEvery = fullCycle / nextCount;
    if (flipEvery < minFlip) {
      flipEvery = minFlip;
    }

    const offset = Number.parseFloat(getInput("anim-offset").value);
    anim.phase += dt;
    while (anim.phase >= flipEvery) {
      anim.phase -= flipEvery;
      anim.idx = (anim.idx + 1) % anim.n;
    }

    const step = frameStep(anim.n, offset);
    const canonical = seedMod100(anim.baseLo + anim.idx * step);
    const [r, g, b] = seedsFromCanonicalBase(canonical, offset);
    getInput("seed-r").value = String(r);
    getInput("seed-g").value = String(g);
    getInput("seed-b").value = String(b);
    update();
    anim.raf = requestAnimationFrame(tick);
  };

  const startAnim = () => {
    stopAnim();
    const now = performance.now();
    anim = {
      kind: "step",
      baseLo: seedMod100(getInput("seed-r").value),
      idx: 0,
      phase: 0,
      last: now,
      n: Math.min(64, Math.max(2, Number.parseInt(getInput("anim-frame-count").value, 10))),
    };
    anim.raf = requestAnimationFrame(tick);
  };

  return {
    startAnim,
    stopAnim,
    syncBaseToSeed: () => {
      if (anim?.kind === "step") {
        anim.baseLo = seedMod100(getInput("seed-r").value);
      }
    },
  };
};
