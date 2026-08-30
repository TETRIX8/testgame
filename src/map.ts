export const WORLD = {
  minX: -740,
  maxX: 740,
  minZ: -580,
  maxZ: 920,
} as const;

export const MAGAS = { x: 214, z: -268 };
export const NAZRAN = { x: -236, z: -312 };
export const ARMKHI = { x: -128, z: 268 };
export const DJEYRAKH = { x: 18, z: 338 };
export const EGIKAL = { x: 96, z: 508 };
export const TARGIM = { x: -46, z: 548 };
export const HAMHI = { x: 24, z: 528 };
export const VOVNUSHKI = { x: 214, z: 662 };
export const ERZI = { x: -88, z: 412 };
export const THABA = { x: 54, z: 588 };

export type PoiId =
  | "barta"
  | "palace"
  | "mosque"
  | "silk"
  | "mother"
  | "father"
  | "nazran-market"
  | "memorial"
  | "nazran-mosque"
  | "armkhi"
  | "djeyrakh"
  | "egikal"
  | "targim"
  | "vovnushki"
  | "erzi"
  | "thaba";

export type Poi = {
  id: PoiId;
  name: string;
  ingush?: string;
  x: number;
  z: number;
  r: number;
  region: string;
};

export const POIS: Poi[] = [
  { id: "barta", name: "Башня Согласия", ingush: "Барта гӀала", x: MAGAS.x, z: MAGAS.z, r: 28, region: "Магас" },
  { id: "palace", name: "Президентский дворец", x: MAGAS.x - 62, z: MAGAS.z + 8, r: 22, region: "Магас" },
  { id: "mosque", name: "Мечеть «Сердце Кавказа»", x: MAGAS.x + 78, z: MAGAS.z - 64, r: 28, region: "Магас" },
  { id: "silk", name: "Парк «Шелковый путь»", x: MAGAS.x + 8, z: MAGAS.z + 42, r: 26, region: "Магас" },
  { id: "mother", name: "Аллея матери", x: MAGAS.x - 18, z: MAGAS.z - 92, r: 18, region: "Магас" },
  { id: "father", name: "Аллея отца", x: MAGAS.x + 36, z: MAGAS.z - 92, r: 18, region: "Магас" },
  { id: "nazran-market", name: "Базар Назрани", x: NAZRAN.x + 18, z: NAZRAN.z + 12, r: 24, region: "Назрань" },
  { id: "memorial", name: "Мемориал Памяти и Славы", x: NAZRAN.x + 96, z: NAZRAN.z + 118, r: 28, region: "Назрань" },
  { id: "nazran-mosque", name: "Соборная мечеть Назрани", x: NAZRAN.x - 70, z: NAZRAN.z - 40, r: 22, region: "Назрань" },
  { id: "armkhi", name: "Курорт Армхи", x: ARMKHI.x, z: ARMKHI.z, r: 26, region: "Джейрах" },
  { id: "djeyrakh", name: "Село Джейрах", x: DJEYRAKH.x, z: DJEYRAKH.z, r: 22, region: "Джейрах" },
  { id: "egikal", name: "Эгикал", ingush: "Эгилкхале", x: EGIKAL.x, z: EGIKAL.z, r: 32, region: "Джейрах" },
  { id: "targim", name: "Таргим", x: TARGIM.x, z: TARGIM.z, r: 26, region: "Джейрах" },
  { id: "vovnushki", name: "Вовнушки", ingush: "Вовнашке", x: VOVNUSHKI.x, z: VOVNUSHKI.z, r: 30, region: "Джейрах" },
  { id: "erzi", name: "Эрзи", x: ERZI.x, z: ERZI.z, r: 24, region: "Джейрах" },
  { id: "thaba", name: "Храм Тхаба-Ерды", x: THABA.x, z: THABA.z, r: 18, region: "Джейрах" },
];

/** Highway and gorge road as [x1,z1,x2,z2] segments. */
export const HIGHWAY: [number, number, number, number][] = [
  [NAZRAN.x, NAZRAN.z, -80, -290],
  [-80, -290, 108, -272],
  [108, -272, MAGAS.x, MAGAS.z + 8],
  [MAGAS.x, MAGAS.z + 8, 214, -150],
  [214, -150, 140, -40],
  [140, -40, 70, 80],
  [70, 80, 36, 200],
  [36, 200, -40, 250],
  [-40, 250, ARMKHI.x, ARMKHI.z],
  [ARMKHI.x, ARMKHI.z, 0, 310],
  [0, 310, DJEYRAKH.x, DJEYRAKH.z],
  [DJEYRAKH.x, DJEYRAKH.z, 40, 430],
  [40, 430, EGIKAL.x, EGIKAL.z],
  [EGIKAL.x, EGIKAL.z, HAMHI.x, HAMHI.z],
  [HAMHI.x, HAMHI.z, TARGIM.x, TARGIM.z],
  [40, 430, ERZI.x, ERZI.z],
  [EGIKAL.x, EGIKAL.z, 150, 580],
  [150, 580, VOVNUSHKI.x - 30, VOVNUSHKI.z],
  [TARGIM.x, TARGIM.z, THABA.x, THABA.z],
];

export const SPAWN = { x: MAGAS.x + 14, z: MAGAS.z + 56, yaw: Math.PI };

export function dist2(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

export function dist(ax: number, az: number, bx: number, bz: number): number {
  return Math.sqrt(dist2(ax, az, bx, bz));
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7 + 13.7) * 43758.5453;
  return n - Math.floor(n);
}

export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm(x: number, z: number, oct = 4): number {
  let v = 0;
  let a = 0.5;
  let f = 1;
  let s = 0;
  for (let i = 0; i < oct; i++) {
    v += a * valueNoise(x * f, z * f);
    s += a;
    a *= 0.5;
    f *= 2.05;
  }
  return v / s;
}

export function nearestOnSegments(
  x: number,
  z: number,
  segs: [number, number, number, number][],
): { d: number; x: number; z: number; t: number } {
  let best = 1e9;
  let px = x;
  let pz = z;
  let pt = 0;
  for (const [ax, az, bx, bz] of segs) {
    const abx = bx - ax;
    const abz = bz - az;
    const len2 = abx * abx + abz * abz || 1;
    const t = clamp(((x - ax) * abx + (z - az) * abz) / len2, 0, 1);
    const qx = ax + abx * t;
    const qz = az + abz * t;
    const d = dist(x, z, qx, qz);
    if (d < best) {
      best = d;
      px = qx;
      pz = qz;
      pt = t;
    }
  }
  return { d: best, x: px, z: pz, t: pt };
}
