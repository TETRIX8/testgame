import {
  ARMKHI,
  DJEYRAKH,
  EGIKAL,
  HIGHWAY,
  MAGAS,
  NAZRAN,
  TARGIM,
  VOVNUSHKI,
  WORLD,
  clamp,
  fbm,
  nearestOnSegments,
  smoothstep,
  valueNoise,
} from "./map";

const MAGAS_HALF = 118;
const NAZRAN_HALF = 132;

export function cityBlend(x: number, z: number): { magas: number; nazran: number } {
  const dm = Math.max(Math.abs(x - MAGAS.x) / MAGAS_HALF, Math.abs(z - MAGAS.z) / 108);
  const dn = Math.max(Math.abs(x - NAZRAN.x) / NAZRAN_HALF, Math.abs(z - NAZRAN.z) / 118);
  return {
    magas: 1 - smoothstep(0.72, 1.12, dm),
    nazran: 1 - smoothstep(0.7, 1.15, dn),
  };
}

export function regionName(x: number, z: number): string {
  const { magas, nazran } = cityBlend(x, z);
  if (magas > 0.45) return "Магас";
  if (nazran > 0.45) return "Назрань";
  if (z > 600) return "Вовнушки";
  if (z > 470 && x > 40) return "Эгикал";
  if (z > 470 && x < 20) return "Таргим";
  if (z > 240) return "Джейрахское ущелье";
  if (z > 40) return "Предгорья";
  return "Равнина ГӀалгӀайче";
}

export function heightAt(x: number, z: number): number {
  const nx = clamp(x, WORLD.minX, WORLD.maxX);
  const nz = clamp(z, WORLD.minZ, WORLD.maxZ);

  let h = 2.2 + fbm(nx * 0.0065, nz * 0.0065, 3) * 5.5;

  const mountain = smoothstep(-30, 320, nz);
  const ridge = fbm(nx * 0.0042 + 8, nz * 0.0036, 5);
  const peaks = Math.pow(Math.max(0, ridge - 0.32), 1.35);
  h += mountain * (14 + peaks * 118 + Math.max(0, nz - 180) * 0.085);

  const gx = nx - 28 - valueNoise(nz * 0.01, 4) * 18;
  const gorgeW = 26 + valueNoise(nz * 0.012, 9) * 14;
  const gorge = Math.exp((-gx * gx) / (2 * gorgeW * gorgeW));
  h -= mountain * gorge * (22 + Math.max(0, nz - 120) * 0.07);

  const vov = 1 - smoothstep(42, 90, Math.hypot(nx - VOVNUSHKI.x, nz - VOVNUSHKI.z));
  h += vov * 38;
  const gap = Math.abs(nx - VOVNUSHKI.x);
  if (nz > 620 && nz < 710 && gap < 22) h -= (1 - gap / 22) * 36;

  const { magas, nazran } = cityBlend(nx, nz);
  h = h * (1 - magas * 0.92) + 3.4 * magas;
  h = h * (1 - nazran * 0.9) + 3.1 * nazran;

  const arm = 1 - smoothstep(36, 70, Math.hypot(nx - ARMKHI.x, nz - ARMKHI.z));
  h = lerpH(h, 16.5, arm * 0.85);
  const dj = 1 - smoothstep(28, 58, Math.hypot(nx - DJEYRAKH.x, nz - DJEYRAKH.z));
  h = lerpH(h, 22, dj * 0.7);
  const eg = 1 - smoothstep(40, 80, Math.hypot(nx - EGIKAL.x, nz - EGIKAL.z));
  h = lerpH(h, 34, eg * 0.55);
  const tg = 1 - smoothstep(34, 70, Math.hypot(nx - TARGIM.x, nz - TARGIM.z));
  h = lerpH(h, 31, tg * 0.5);

  const road = nearestOnSegments(nx, nz, HIGHWAY);
  if (road.d < 11) {
    const k = 1 - smoothstep(5.5, 11, road.d);
    const rh = heightAtNoRoad(nx, nz);
    h = lerpH(h, Math.max(rh, 2.4) + 0.12, k);
  }

  return h;
}

function heightAtNoRoad(x: number, z: number): number {
  let h = 2.2 + fbm(x * 0.0065, z * 0.0065, 3) * 5.5;
  const mountain = smoothstep(-30, 320, z);
  const ridge = fbm(x * 0.0042 + 8, z * 0.0036, 5);
  const peaks = Math.pow(Math.max(0, ridge - 0.32), 1.35);
  h += mountain * (14 + peaks * 118 + Math.max(0, z - 180) * 0.085);
  const gx = x - 28;
  const gorge = Math.exp((-gx * gx) / (2 * 30 * 30));
  h -= mountain * gorge * (22 + Math.max(0, z - 120) * 0.07);
  const { magas, nazran } = cityBlend(x, z);
  h = h * (1 - magas * 0.92) + 3.4 * magas;
  h = h * (1 - nazran * 0.9) + 3.1 * nazran;
  return h;
}

function lerpH(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function slopeAt(x: number, z: number, e = 1.4): { nx: number; ny: number; nz: number } {
  const hL = heightAt(x - e, z);
  const hR = heightAt(x + e, z);
  const hD = heightAt(x, z - e);
  const hU = heightAt(x, z + e);
  const nx = hL - hR;
  const nz = hD - hU;
  const ny = e * 2;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { nx: nx / len, ny: ny / len, nz: nz / len };
}

export function onRoad(x: number, z: number): boolean {
  const { magas, nazran } = cityBlend(x, z);
  if (magas > 0.35) {
    const gx = ((x - 120) % 28 + 28) % 28;
    const gz = ((z + 372) % 28 + 28) % 28;
    if (gx < 4.4 || gx > 23.6 || gz < 4.4 || gz > 23.6) return true;
  }
  if (nazran > 0.3) {
    const road = nearestOnSegments(x, z, nazranLocalRoads());
    if (road.d < 5.2) return true;
  }
  return nearestOnSegments(x, z, HIGHWAY).d < 6.2;
}

let _nazranRoads: [number, number, number, number][] | null = null;
export function nazranLocalRoads(): [number, number, number, number][] {
  if (_nazranRoads) return _nazranRoads;
  const c = NAZRAN;
  _nazranRoads = [
    [c.x - 110, c.z, c.x + 110, c.z + 8],
    [c.x, c.z - 100, c.x + 10, c.z + 110],
    [c.x - 80, c.z - 70, c.x + 90, c.z - 40],
    [c.x - 90, c.z + 50, c.x + 70, c.z + 80],
    [c.x + 40, c.z - 90, c.x + 95, c.z + 100],
    [c.x - 100, c.z - 20, c.x - 40, c.z + 90],
  ];
  return _nazranRoads;
}

export function magasGridRoads(): [number, number, number, number][] {
  const segs: [number, number, number, number][] = [];
  const xs = [120, 148, 176, 204, 232, 260, 288, 316];
  const zs = [-372, -344, -316, -288, -260, -232, -204, -176];
  for (const x of xs) segs.push([x, zs[0], x, zs[zs.length - 1]]);
  for (const z of zs) segs.push([xs[0], z, xs[xs.length - 1], z]);
  return segs;
}
