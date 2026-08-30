import * as THREE from "three";

export type Tex = {
  stone: THREE.CanvasTexture;
  plaster: THREE.CanvasTexture;
  windows: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  roof: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  road: THREE.CanvasTexture;
  gold: THREE.CanvasTexture;
  tile: THREE.CanvasTexture;
  flag: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  pine: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
};

function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat = 1,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d");
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeTextures(): Tex {
  const stone = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#6d6256";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(${90 + (i % 40)},${80 + (i % 30)},${70 + (i % 20)},0.35)`;
      const bw = 18 + (i % 28);
      const bh = 10 + (i % 12);
      ctx.fillRect((i * 47) % w, (i * 31) % h, bw, bh);
    }
  }, 2);
  const plaster = canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#efe6d2";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(200,180,140,0.25)";
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 17) % w, (i * 23) % h, 12, 8);
  }, 2);
  const windows = canvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = "#d9cbb0";
    ctx.fillRect(0, 0, w, h);
    for (let y = 12; y < h - 8; y += 28) {
      for (let x = 10; x < w - 8; x += 22) {
        ctx.fillStyle = y % 56 < 28 ? "#2a4a62" : "#1c3348";
        ctx.fillRect(x, y, 12, 16);
        ctx.fillStyle = "rgba(220,240,255,0.15)";
        ctx.fillRect(x, y, 6, 8);
      }
    }
  }, 1);
  const brick = canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#8a5a48";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#cbb6a4";
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 12) {
      const off = (y / 12) % 2 === 0 ? 0 : 14;
      for (let x = -14; x < w; x += 28) ctx.strokeRect(x + off, y, 26, 10);
    }
  }, 2);
  const roof = canvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = "#3a3f48";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#2a2e34";
    for (let y = 0; y < h; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }, 2);
  const grass = canvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#4a6b38";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = i % 3 ? "#5c7e42" : "#3d5a30";
      ctx.fillRect((i * 13) % w, (i * 29) % h, 3, 6);
    }
  }, 24);
  const road = canvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = "#3a3d42";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#4a4e54";
    ctx.fillRect(0, 30, w, 4);
  }, 1);
  const gold = canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#f0d48a");
    g.addColorStop(1, "#b8872a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const tile = canvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = "#2f6f6a";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#1e4c48";
    for (let i = 0; i < 8; i++) ctx.strokeRect(i * 8, i * 8, 16, 16);
  }, 2);
  const flag = canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#2f8a33";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#c41e3a";
    ctx.lineWidth = 8;
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  const bark = canvasTex(32, 64, (ctx, w, h) => {
    ctx.fillStyle = "#5a3d28";
    ctx.fillRect(0, 0, w, h);
  });
  const pine = canvasTex(32, 32, (ctx, w, h) => {
    ctx.fillStyle = "#2f4a2c";
    ctx.fillRect(0, 0, w, h);
  });
  const water = canvasTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = "#2a5c68";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(180,220,230,0.2)";
    ctx.fillRect(0, 20, w, 8);
  }, 8);
  return { stone, plaster, windows, brick, roof, grass, road, gold, tile, flag, bark, pine, water };
}

export function pyramidRoof(size: number, height: number, mat: THREE.Material): THREE.Mesh {
  const g = new THREE.ConeGeometry(size * 0.78, height, 4);
  g.rotateY(Math.PI / 4);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

export function combatTower(
  tex: Tex,
  height = 18,
  base = 4.2,
): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.92, color: 0xcfc4b4 });
  const dark = new THREE.MeshStandardMaterial({ map: tex.roof, roughness: 0.7, color: 0x4a4540 });
  const levels = 5;
  let y = 0;
  for (let i = 0; i < levels; i++) {
    const t = i / levels;
    const w = base * (1 - t * 0.28);
    const h = height / levels;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stone);
    box.position.y = y + h / 2;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);
    if (i > 1) {
      for (let k = 0; k < 4; k++) {
        const slit = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.7, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x1a1510 }),
        );
        const a = (k * Math.PI) / 2;
        slit.position.set(Math.cos(a) * w * 0.51, y + h * 0.55, Math.sin(a) * w * 0.51);
        slit.rotation.y = a;
        g.add(slit);
      }
    }
    y += h;
  }
  const roof = pyramidRoof(base * 0.82, base * 0.7, dark);
  roof.position.y = y + base * 0.32;
  g.add(roof);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.6 }));
  cap.position.y = y + base * 0.72;
  g.add(cap);
  return g;
}

export function livingTower(tex: Tex, h = 9, w = 6): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: tex.stone, color: 0xb9b0a4, roughness: 0.95 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.92), m);
  body.position.y = h / 2;
  body.castShadow = true;
  g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.45, w), new THREE.MeshStandardMaterial({ map: tex.roof }));
  roof.position.y = h + 0.2;
  g.add(roof);
  return g;
}

export function modernBuilding(
  tex: Tex,
  w: number,
  d: number,
  h: number,
  color = 0xf2ead8,
): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: tex.windows,
    color,
    roughness: 0.55,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.y = h / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function palace(tex: Tex): THREE.Group {
  const g = new THREE.Group();
  const cream = new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xfff6e4, roughness: 0.45 });
  const gold = new THREE.MeshStandardMaterial({ map: tex.gold, metalness: 0.55, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(38, 12, 22), cream);
  body.position.y = 6;
  body.castShadow = true;
  g.add(body);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 18), cream);
  wingL.position.set(-22, 4.5, 0);
  g.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 22;
  g.add(wingR);
  for (let i = -5; i <= 5; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 10, 10), cream);
    col.position.set(i * 2.8, 5, 11.2);
    g.add(col);
  }
  const ped = new THREE.Mesh(new THREE.BoxGeometry(34, 1.2, 3), cream);
  ped.position.set(0, 10.4, 11);
  g.add(ped);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.5, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), gold);
  dome.position.y = 14.2;
  g.add(dome);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 4, 8), gold);
  spire.position.y = 18.5;
  g.add(spire);
  return g;
}

export function mosqueHeart(tex: Tex): THREE.Group {
  const g = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xf7f1e4, roughness: 0.5 });
  const gold = new THREE.MeshStandardMaterial({ map: tex.gold, metalness: 0.5, roughness: 0.32 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 36), wall);
  body.position.y = 7;
  body.castShadow = true;
  g.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), gold);
  dome.position.y = 16;
  g.add(dome);
  for (const [x, z] of [
    [-20, -20],
    [20, -20],
    [-20, 20],
    [20, 20],
  ] as [number, number][]) {
    const t = combatTower(tex, 28, 3.1);
    t.position.set(x, 0, z);
    t.scale.setScalar(0.72);
    g.add(t);
  }
  return g;
}

export function agreementTower(tex: Tex): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    map: tex.plaster,
    color: 0xfff3dc,
    roughness: 0.48,
    metalness: 0.06,
    emissive: 0x3a2a12,
    emissiveIntensity: 0.18,
  });
  const gold = new THREE.MeshStandardMaterial({
    map: tex.gold,
    color: 0xe6c56a,
    metalness: 0.55,
    roughness: 0.32,
    emissive: 0x4a3a10,
    emissiveIntensity: 0.25,
  });
  const h = 100;
  const geo = new THREE.CylinderGeometry(6.2, 11.5, h, 4);
  geo.rotateY(Math.PI / 4);
  const body = new THREE.Mesh(geo, stone);
  body.position.y = h / 2;
  body.castShadow = true;
  g.add(body);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(18, 3.6, 18), gold);
  belt.position.y = 24;
  g.add(belt);
  const belt2 = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 14), gold);
  belt2.position.y = 62;
  g.add(belt2);
  const roof = pyramidRoof(16, 14, gold);
  roof.position.y = h + 6;
  g.add(roof);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 5, 8.4),
    new THREE.MeshStandardMaterial({ color: 0x9fd4ea, transparent: true, opacity: 0.5, metalness: 0.6, emissive: 0x224455, emissiveIntensity: 0.2 }),
  );
  glass.position.y = h - 4;
  g.add(glass);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 3.6),
    new THREE.MeshStandardMaterial({ map: tex.flag, side: THREE.DoubleSide }),
  );
  flag.position.set(4.2, h + 12, 0);
  g.add(flag);
  return g;
}

export function nineTowers(tex: Tex): THREE.Group {
  const g = new THREE.Group();
  const heights = [14, 11, 16, 9, 18, 12, 10, 15, 13];
  heights.forEach((h, i) => {
    const t = combatTower(tex, h, 2.6);
    const a = (i / 9) * Math.PI * 1.15 - 0.4;
    t.position.set(Math.cos(a) * 16, 0, Math.sin(a) * 10);
    t.scale.setScalar(0.85);
    g.add(t);
  });
  const wire = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.8 });
  for (let i = 0; i < 8; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.08, 0.08), wire);
    bar.position.set(0, 8 + (i % 3), 0);
    bar.rotation.y = i * 0.4;
    g.add(bar);
  }
  const col = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 18), new THREE.MeshStandardMaterial({ map: tex.stone, color: 0x9a9388 }));
  col.position.y = 0.2;
  g.add(col);
  return g;
}

export function church(tex: Tex): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: tex.stone, color: 0xb8b0a4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 16), m);
  body.position.y = 3;
  g.add(body);
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 6, 10), m);
  apse.position.set(0, 3, 8);
  g.add(apse);
  return g;
}

export function carMesh(color: number): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 4.4), paint);
  body.position.y = 0.55;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: 0x89b8c9, metalness: 0.3, roughness: 0.2, transparent: true, opacity: 0.85 }));
  cabin.position.set(0, 1.15, -0.2);
  g.add(cabin);
  const wheelG = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10);
  wheelG.rotateZ(Math.PI / 2);
  for (const [x, z] of [
    [-1.05, 1.35],
    [1.05, 1.35],
    [-1.05, -1.35],
    [1.05, -1.35],
  ] as [number, number][]) {
    const w = new THREE.Mesh(wheelG, dark);
    w.position.set(x, 0.38, z);
    g.add(w);
  }
  return g;
}

export type PersonKind = "elder" | "youth" | "woman" | "host";

export function personMesh(kind: PersonKind, seed = 0): THREE.Group {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: seed % 2 ? 0xd2b08a : 0xc4a07a, roughness: 0.8 });
  const shirtC =
    kind === "elder" ? 0x3a2a20 : kind === "woman" ? 0x7a2440 : kind === "host" ? 0x2c4a38 : [0x2a5a8a, 0xcfc6b8, 0x3d6b4a][seed % 3];
  const shirt = new THREE.MeshStandardMaterial({ color: shirtC, roughness: 0.75 });
  const pants = new THREE.MeshStandardMaterial({ color: kind === "woman" ? shirtC : 0x2a2e33, roughness: 0.8 });
  const bodyH = kind === "elder" ? 1.15 : 1.25;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, bodyH, 0.32), shirt);
  torso.position.y = 0.95;
  torso.castShadow = true;
  g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skin);
  head.position.y = 1.7;
  g.add(head);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.22), pants);
  const l1 = leg.clone();
  l1.position.set(-0.14, 0.35, 0);
  const l2 = leg.clone();
  l2.position.set(0.14, 0.35, 0);
  g.add(l1, l2);
  if (kind === "elder") {
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0xefeee8 }));
    hat.position.y = 1.92;
    g.add(hat);
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.12), new THREE.MeshStandardMaterial({ color: 0xd8d4cc }));
    beard.position.set(0, 1.55, 0.18);
    g.add(beard);
  }
  if (kind === "woman") {
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: 0xf2efe6 }));
    scarf.position.y = 1.82;
    g.add(scarf);
    const dress = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), shirt);
    dress.position.y = 0.7;
    g.add(dress);
  }
  g.userData.kind = kind;
  return g;
}

export function benchMesh(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 0.8 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), wood);
  seat.position.y = 0.45;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.1), wood);
  back.position.set(0, 0.72, -0.22);
  g.add(back);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.4), wood);
  const a = leg.clone();
  a.position.set(-0.75, 0.22, 0);
  const b = leg.clone();
  b.position.set(0.75, 0.22, 0);
  g.add(a, b);
  return g;
}

export function stallMesh(color: number): THREE.Group {
  const g = new THREE.Group();
  const post = new THREE.MeshStandardMaterial({ color: 0x6a4a2e });
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.4), post);
  table.position.y = 0.9;
  g.add(table);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.6), cloth);
  roof.position.y = 2.1;
  g.add(roof);
  return g;
}

export function flagPole(tex: Tex, h = 8): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, h, 8), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.5 }));
  pole.position.y = h / 2;
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), new THREE.MeshStandardMaterial({ map: tex.flag, side: THREE.DoubleSide }));
  flag.position.set(1.1, h - 0.8, 0);
  g.add(flag);
  return g;
}

export function fountain(): THREE.Group {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xd8d0c4 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.4, 0.6, 16), stone);
  base.position.y = 0.3;
  g.add(base);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.2, 16), new THREE.MeshStandardMaterial({ color: 0x4aa0b8, transparent: true, opacity: 0.7 }));
  water.position.y = 0.65;
  g.add(water);
  return g;
}

export function statueMother(): THREE.Group {
  const g = new THREE.Group();
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a5a28, metalness: 0.4, roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 0.6), bronze);
  body.position.y = 1.4;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), bronze);
  head.position.y = 2.7;
  g.add(head);
  const child = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.3), bronze);
  child.position.set(0.55, 1.1, 0.1);
  g.add(child);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 1.2), new THREE.MeshStandardMaterial({ color: 0xcfc6b8 }));
  plinth.position.y = 0.2;
  g.add(plinth);
  return g;
}

export function statueFather(): THREE.Group {
  const g = statueMother();
  g.children[0].scale.set(1.1, 1.15, 1.1);
  return g;
}

export type Collider = { minX: number; maxX: number; minZ: number; maxZ: number };
