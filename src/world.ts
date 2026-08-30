import * as THREE from "three";
import {
  ARMKHI,
  DJEYRAKH,
  EGIKAL,
  ERZI,
  HAMHI,
  HIGHWAY,
  MAGAS,
  NAZRAN,
  TARGIM,
  THABA,
  VOVNUSHKI,
  WORLD,
  dist,
  hash2,
  mulberry32,
} from "./map";
import { cityBlend, heightAt, magasGridRoads, nazranLocalRoads, onRoad } from "./height";
import {
  agreementTower,
  benchMesh,
  carMesh,
  church,
  combatTower,
  flagPole,
  fountain,
  livingTower,
  makeTextures,
  mosqueHeart,
  modernBuilding,
  nineTowers,
  palace,
  stallMesh,
  statueFather,
  statueMother,
  type Collider,
  type Tex,
} from "./meshes";

export type Bench = { x: number; z: number; y: number };
export type CarSpawn = { x: number; z: number; yaw: number; color: number; id: string };
export type NpcSpawn = {
  x: number;
  z: number;
  kind: "elder" | "youth" | "woman" | "host";
  name: string;
  wander: number;
  special?: "magomed" | "grandpa" | "host";
};

export type World = {
  scene: THREE.Scene;
  colliders: Collider[];
  benches: Bench[];
  cars: CarSpawn[];
  npcs: NpcSpawn[];
  guestSpot: { x: number; z: number };
};

function addCollider(list: Collider[], x: number, z: number, hx: number, hz: number): void {
  list.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz });
}

function roadRibbon(
  segs: [number, number, number, number][],
  width: number,
  tex: Tex,
  yOff = 0.08,
): THREE.Mesh {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let v = 0;
  let u = 0;
  for (const [ax, az, bx, bz] of segs) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    const px = (-dz / len) * width * 0.5;
    const pz = (dx / len) * width * 0.5;
    const y1 = heightAt(ax, az) + yOff;
    const y2 = heightAt(bx, bz) + yOff;
    positions.push(ax + px, y1, az + pz, ax - px, y1, az - pz, bx + px, y2, bz + pz, bx - px, y2, bz - pz);
    const ul = len / 8;
    uvs.push(0, u, 1, u, 0, u + ul, 1, u + ul);
    indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    v += 4;
    u += ul;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ map: tex.road, roughness: 0.95, color: 0x9aa0a6 }),
  );
  m.receiveShadow = true;
  return m;
}

function terrainMesh(tex: Tex): THREE.Mesh {
  const w = WORLD.maxX - WORLD.minX;
  const d = WORLD.maxZ - WORLD.minZ;
  const seg = 196;
  const geo = new THREE.PlaneGeometry(w, d, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const { magas, nazran } = cityBlend(x, z);
    let r = 0.35;
    let g = 0.48;
    let b = 0.22;
    if (h > 70) {
      r = 0.92;
      g = 0.93;
      b = 0.95;
    } else if (h > 42) {
      r = 0.55;
      g = 0.52;
      b = 0.46;
    } else if (z > 80) {
      r = 0.32;
      g = 0.46;
      b = 0.24;
    }
    if (magas > 0.4 || nazran > 0.4) {
      r = 0.45;
      g = 0.52;
      b = 0.32;
    }
    if (onRoad(x, z)) {
      r = 0.28;
      g = 0.29;
      b = 0.3;
    }
    col[i * 3] = r;
    col[i * 3 + 1] = g;
    col[i * 3 + 2] = b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex.grass,
    roughness: 0.95,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function waterStrip(ax: number, az: number, bx: number, bz: number, width: number, tex: Tex): THREE.Mesh {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, len),
    new THREE.MeshStandardMaterial({
      map: tex.water,
      color: 0x3a7a88,
      roughness: 0.2,
      metalness: 0.3,
      transparent: true,
      opacity: 0.88,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.rotation.z = Math.atan2(dx, dz);
  mesh.position.set((ax + bx) / 2, 1.6, (az + bz) / 2);
  return mesh;
}

export function buildWorld(): World {
  const tex = makeTextures();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87a8c4);
  scene.fog = new THREE.FogExp2(0x9bb4c8, 0.00155);

  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6a5a40, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b0, 1.35);
  sun.position.set(70, 210, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -220;
  sun.shadow.camera.right = 220;
  sun.shadow.camera.top = 220;
  sun.shadow.camera.bottom = -220;
  sun.shadow.camera.far = 700;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffe6c8, 0.55);
  fill.position.set(30, 90, 160);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0x405040, 0.25));

  scene.add(terrainMesh(tex));
  scene.add(waterStrip(-700, -430, 700, -400, 22, tex));
  scene.add(waterStrip(40, 180, 10, 820, 14, tex));

  const colliders: Collider[] = [];
  const benches: Bench[] = [];
  const cars: CarSpawn[] = [];
  const npcs: NpcSpawn[] = [];
  const rng = mulberry32(214);

  scene.add(roadRibbon(HIGHWAY, 9.5, tex));
  scene.add(roadRibbon(magasGridRoads(), 7.2, tex, 0.1));
  scene.add(roadRibbon(nazranLocalRoads(), 7.4, tex, 0.1));

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x7ea8c9, side: THREE.BackSide, fog: false }),
  );
  scene.add(sky);

  // --- Magas ---
  const barta = agreementTower(tex);
  barta.position.set(MAGAS.x, heightAt(MAGAS.x, MAGAS.z), MAGAS.z);
  scene.add(barta);
  addCollider(colliders, MAGAS.x, MAGAS.z, 8, 8);

  const pal = palace(tex);
  pal.position.set(MAGAS.x - 62, heightAt(MAGAS.x - 62, MAGAS.z + 8), MAGAS.z + 8);
  scene.add(pal);
  addCollider(colliders, MAGAS.x - 62, MAGAS.z + 8, 26, 14);

  const mos = mosqueHeart(tex);
  mos.position.set(MAGAS.x + 78, heightAt(MAGAS.x + 78, MAGAS.z - 64), MAGAS.z - 64);
  scene.add(mos);
  addCollider(colliders, MAGAS.x + 78, MAGAS.z - 64, 24, 24);

  const ft = fountain();
  ft.position.set(MAGAS.x - 4, heightAt(MAGAS.x - 4, MAGAS.z + 18), MAGAS.z + 18);
  scene.add(ft);

  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(34, 28),
    new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xe8dcc4, roughness: 0.85 }),
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(MAGAS.x, heightAt(MAGAS.x, MAGAS.z) + 0.06, MAGAS.z);
  scene.add(plaza);

  const park = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 36),
    new THREE.MeshStandardMaterial({ color: 0x4f7a3c, roughness: 0.95 }),
  );
  park.rotation.x = -Math.PI / 2;
  park.position.set(MAGAS.x + 6, heightAt(MAGAS.x + 6, MAGAS.z + 40) + 0.07, MAGAS.z + 40);
  park.receiveShadow = true;
  scene.add(park);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fx = MAGAS.x + Math.cos(a) * 30;
    const fz = MAGAS.z + Math.sin(a) * 30;
    const f = flagPole(tex, 7);
    f.position.set(fx, heightAt(fx, fz), fz);
    scene.add(f);
  }

  const sm = statueMother();
  sm.position.set(MAGAS.x - 18, heightAt(MAGAS.x - 18, MAGAS.z - 92), MAGAS.z - 92);
  scene.add(sm);
  const sf = statueFather();
  sf.position.set(MAGAS.x + 36, heightAt(MAGAS.x + 36, MAGAS.z - 92), MAGAS.z - 92);
  scene.add(sf);

  for (let ix = 0; ix < 7; ix++) {
    for (let iz = 0; iz < 6; iz++) {
      const x = 128 + ix * 28 + (ix % 2) * 2;
      const z = -360 + iz * 28;
      if (dist(x, z, MAGAS.x, MAGAS.z) < 62) continue;
      if (dist(x, z, MAGAS.x + 8, MAGAS.z + 42) < 34) continue;
      if (dist(x, z, MAGAS.x - 62, MAGAS.z + 8) < 40) continue;
      if (dist(x, z, MAGAS.x + 78, MAGAS.z - 64) < 42) continue;
      const h = 8 + Math.floor(rng() * 10);
      const w = 10 + rng() * 6;
      const d = 10 + rng() * 6;
      const b = modernBuilding(tex, w, d, h, rng() > 0.5 ? 0xf3ead8 : 0xe7f0f4);
      b.position.set(x, heightAt(x, z), z);
      scene.add(b);
      addCollider(colliders, x, z, w * 0.52, d * 0.52);
    }
  }

  for (let i = 0; i < 8; i++) {
    const x = MAGAS.x - 8 + i * 4.2;
    const z = MAGAS.z + 16;
    const b = benchMesh();
    const y = heightAt(x, z);
    b.position.set(x, y, z);
    scene.add(b);
    benches.push({ x, z, y });
  }

  cars.push({ x: MAGAS.x + 11, z: MAGAS.z + 18, yaw: 0, color: 0x1c8f3e, id: "park-suv" });
  cars.push({ x: MAGAS.x - 40, z: MAGAS.z - 20, yaw: Math.PI / 2, color: 0xcfc6b0, id: "palace-sedan" });

  npcs.push(
    { x: MAGAS.x + 20, z: MAGAS.z + 22, kind: "elder", name: "Дед Юсуп", wander: 8, special: "grandpa" },
    { x: MAGAS.x - 50, z: MAGAS.z + 4, kind: "elder", name: "Магомед", wander: 5, special: "magomed" },
    { x: MAGAS.x + 4, z: MAGAS.z + 30, kind: "elder", name: "Ахмед", wander: 6 },
    { x: MAGAS.x - 10, z: MAGAS.z + 22, kind: "youth", name: "Адам", wander: 22 },
    { x: MAGAS.x + 40, z: MAGAS.z - 10, kind: "woman", name: "Зарема", wander: 16 },
    { x: MAGAS.x - 20, z: MAGAS.z - 80, kind: "woman", name: "Лиза", wander: 10 },
    { x: MAGAS.x + 70, z: MAGAS.z - 40, kind: "elder", name: "Исса", wander: 12 },
    { x: MAGAS.x + 12, z: MAGAS.z - 30, kind: "youth", name: "Муса", wander: 18 },
  );

  // --- Nazran ---
  const mem = nineTowers(tex);
  mem.position.set(NAZRAN.x + 96, heightAt(NAZRAN.x + 96, NAZRAN.z + 118), NAZRAN.z + 118);
  scene.add(mem);
  addCollider(colliders, NAZRAN.x + 96, NAZRAN.z + 118, 22, 14);

  const nmos = mosqueHeart(tex);
  nmos.scale.setScalar(0.62);
  nmos.position.set(NAZRAN.x - 70, heightAt(NAZRAN.x - 70, NAZRAN.z - 40), NAZRAN.z - 40);
  scene.add(nmos);
  addCollider(colliders, NAZRAN.x - 70, NAZRAN.z - 40, 16, 16);

  for (let i = 0; i < 90; i++) {
    const x = NAZRAN.x - 110 + (i % 12) * 18 + (hash2(i, 3) - 0.5) * 6;
    const z = NAZRAN.z - 100 + Math.floor(i / 12) * 22 + (hash2(i, 7) - 0.5) * 8;
    if (dist(x, z, NAZRAN.x + 18, NAZRAN.z + 12) < 22) continue;
    if (dist(x, z, NAZRAN.x - 70, NAZRAN.z - 40) < 24) continue;
    const h = 5 + Math.floor(rng() * 7);
    const b = modernBuilding(tex, 8 + rng() * 5, 8 + rng() * 5, h, rng() > 0.4 ? 0xd9c4a8 : 0xe8ddd0);
    b.position.set(x, heightAt(x, z), z);
    scene.add(b);
    addCollider(colliders, x, z, 5, 5);
  }

  for (let i = 0; i < 14; i++) {
    const x = NAZRAN.x + (i % 7) * 3.4 - 8;
    const z = NAZRAN.z + Math.floor(i / 7) * 4;
    const st = stallMesh([0xb33, 0xc90, 0x2a6, 0x248][i % 4]);
    st.position.set(x, heightAt(x, z), z);
    scene.add(st);
  }

  cars.push({ x: NAZRAN.x + 40, z: NAZRAN.z - 8, yaw: -0.4, color: 0x8a2a2a, id: "nazran-car" });
  npcs.push(
    { x: NAZRAN.x + 8, z: NAZRAN.z + 6, kind: "woman", name: "Хава", wander: 8 },
    { x: NAZRAN.x + 20, z: NAZRAN.z, kind: "elder", name: "Джамалдин", wander: 10 },
    { x: NAZRAN.x - 20, z: NAZRAN.z + 20, kind: "youth", name: "Бекхан", wander: 16 },
    { x: NAZRAN.x + 90, z: NAZRAN.z + 110, kind: "elder", name: "Сторож мемориала", wander: 6 },
    { x: NAZRAN.x + 4, z: NAZRAN.z - 30, kind: "woman", name: "Марем", wander: 12 },
  );

  // --- Plains farms ---
  for (let i = 0; i < 18; i++) {
    const x = -80 + (i % 6) * 70 + rng() * 20;
    const z = -80 + Math.floor(i / 6) * 50;
    if (Math.abs(x) < 40) continue;
    const house = livingTower(tex, 5 + rng() * 3, 7);
    house.position.set(x, heightAt(x, z), z);
    scene.add(house);
    addCollider(colliders, x, z, 4, 4);
  }

  // --- Mountains ---
  const placeTowerField = (cx: number, cz: number, n: number, spread: number, combatShare = 0.35) => {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const r = 4 + rng() * spread;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r * 0.7;
      const t = rng() < combatShare ? combatTower(tex, 10 + rng() * 10, 3 + rng()) : livingTower(tex, 6 + rng() * 4, 5 + rng() * 2);
      t.position.set(x, heightAt(x, z), z);
      scene.add(t);
      addCollider(colliders, x, z, 2.6, 2.6);
    }
  };
  placeTowerField(EGIKAL.x, EGIKAL.z, 28, 42, 0.4);
  placeTowerField(TARGIM.x, TARGIM.z, 16, 28, 0.35);
  placeTowerField(HAMHI.x, HAMHI.z, 10, 18, 0.3);
  placeTowerField(ERZI.x, ERZI.z, 18, 30, 0.45);
  placeTowerField(DJEYRAKH.x, DJEYRAKH.z, 8, 16, 0.4);

  const v1 = combatTower(tex, 22, 4.4);
  v1.position.set(VOVNUSHKI.x - 12, heightAt(VOVNUSHKI.x - 12, VOVNUSHKI.z), VOVNUSHKI.z);
  scene.add(v1);
  const v2 = combatTower(tex, 20, 4);
  v2.position.set(VOVNUSHKI.x + 14, heightAt(VOVNUSHKI.x + 14, VOVNUSHKI.z + 6), VOVNUSHKI.z + 6);
  scene.add(v2);
  addCollider(colliders, VOVNUSHKI.x - 12, VOVNUSHKI.z, 3, 3);
  addCollider(colliders, VOVNUSHKI.x + 14, VOVNUSHKI.z + 6, 3, 3);

  const ch = church(tex);
  ch.position.set(THABA.x, heightAt(THABA.x, THABA.z), THABA.z);
  scene.add(ch);
  addCollider(colliders, THABA.x, THABA.z, 6, 9);

  for (let i = 0; i < 8; i++) {
    const x = ARMKHI.x - 20 + (i % 4) * 12;
    const z = ARMKHI.z - 10 + Math.floor(i / 4) * 14;
    const h = modernBuilding(tex, 9, 8, 6, 0xf0ebe0);
    h.position.set(x, heightAt(x, z), z);
    scene.add(h);
    addCollider(colliders, x, z, 5, 4.5);
  }
  cars.push({ x: ARMKHI.x + 16, z: ARMKHI.z + 8, yaw: 0.8, color: 0x3a4a38, id: "armkhi-suv" });

  const guestX = EGIKAL.x - 18;
  const guestZ = EGIKAL.z + 10;
  const guestHouse = livingTower(tex, 8, 8);
  guestHouse.position.set(guestX, heightAt(guestX, guestZ), guestZ);
  scene.add(guestHouse);
  addCollider(colliders, guestX, guestZ, 4.2, 4.2);
  npcs.push({ x: guestX + 6, z: guestZ + 4, kind: "host", name: "Хозяин кунацкой", wander: 4, special: "host" });
  npcs.push(
    { x: DJEYRAKH.x + 8, z: DJEYRAKH.z - 6, kind: "elder", name: "Горный старейшина", wander: 8 },
    { x: EGIKAL.x + 10, z: EGIKAL.z - 8, kind: "elder", name: "Хранитель Эгикала", wander: 10 },
    { x: ARMKHI.x, z: ARMKHI.z + 12, kind: "youth", name: "Проводник", wander: 14 },
    { x: VOVNUSHKI.x - 20, z: VOVNUSHKI.z - 10, kind: "youth", name: "Чабан", wander: 8 },
  );

  // trees
  const pineG = new THREE.ConeGeometry(2.2, 7, 7);
  const pineM = new THREE.MeshStandardMaterial({ map: tex.pine, color: 0x3a5a32 });
  const pines = new THREE.InstancedMesh(pineG, pineM, 420);
  pines.castShadow = true;
  const dummy = new THREE.Object3D();
  let pi = 0;
  for (let i = 0; i < 800 && pi < 420; i++) {
    const x = WORLD.minX + rng() * (WORLD.maxX - WORLD.minX);
    const z = WORLD.minZ + rng() * (WORLD.maxZ - WORLD.minZ);
    const { magas, nazran } = cityBlend(x, z);
    if (magas > 0.5 || nazran > 0.45) continue;
    if (onRoad(x, z)) continue;
    const h = heightAt(x, z);
    if (h < 2 || h > 78) continue;
    dummy.position.set(x, h + 3.4, z);
    const s = 0.7 + rng() * 1.1;
    dummy.scale.set(s, s, s);
    dummy.rotation.y = rng() * 6;
    dummy.updateMatrix();
    pines.setMatrixAt(pi++, dummy.matrix);
  }
  pines.count = pi;
  scene.add(pines);

  const trunkG = new THREE.CylinderGeometry(0.18, 0.24, 2.2, 5);
  const leafG = new THREE.SphereGeometry(1.6, 6, 5);
  const leafM = new THREE.MeshStandardMaterial({ color: 0x6a8a44 });
  const cityTrees = new THREE.Group();
  for (let i = 0; i < 70; i++) {
    const x = MAGAS.x - 90 + (i % 10) * 18;
    const z = MAGAS.z - 100 + Math.floor(i / 10) * 22;
    if (dist(x, z, MAGAS.x, MAGAS.z) < 50) continue;
    if (dist(x, z, MAGAS.x + 8, MAGAS.z + 40) < 28) continue;
    const t = new THREE.Mesh(trunkG, new THREE.MeshStandardMaterial({ map: tex.bark }));
    const l = new THREE.Mesh(leafG, leafM);
    const y = heightAt(x, z);
    t.position.set(x, y + 1.1, z);
    l.position.set(x, y + 3.1, z);
    cityTrees.add(t, l);
  }
  scene.add(cityTrees);

  return { scene, colliders, benches, cars, npcs, guestSpot: { x: guestX + 5, z: guestZ + 3 } };
}
