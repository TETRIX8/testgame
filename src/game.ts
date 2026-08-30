import * as THREE from "three";
import { CODEX, NPC_LINES, QUESTS, RADIO, type QuestId } from "./content";
import { heightAt, onRoad, regionName } from "./height";
import { bindTouch, Input } from "./input";
import {
  ARMKHI,
  DJEYRAKH,
  EGIKAL,
  MAGAS,
  NAZRAN,
  POIS,
  SPAWN,
  VOVNUSHKI,
  WORLD,
  clamp,
  dist,
  lerp,
} from "./map";
import { carMesh, personMesh, type Collider } from "./meshes";
import { buildWorld, type Bench, type NpcSpawn } from "./world";

type Npc = NpcSpawn & {
  mesh: THREE.Group;
  yaw: number;
  homeX: number;
  homeZ: number;
  passenger: boolean;
  approach: boolean;
};

type Car = {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  color: number;
};

export class Game {
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private input: Input;
  private world = buildWorld();
  private playerMesh: THREE.Group;
  private px = SPAWN.x;
  private py = 4;
  private pz = SPAWN.z;
  private yaw = SPAWN.yaw;
  private pitch = -0.06;
  private vx = 0;
  private vz = 0;
  private sitting = false;
  private carIndex: number | null = null;
  private cars: Car[] = [];
  private npcs: Npc[] = [];
  private ezdel = 52;
  private quest = 0;
  private greetCount = 0;
  private greeted = new Set<string>();
  private stood = false;
  private standTimer = 0;
  private standOpen = false;
  private magomedInCar = false;
  private magomedDropped = false;
  private guestDone = false;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private poiSeen = new Set<string>();
  private lastRegion = "";
  private radioT = 0;
  private radioI = 0;
  private sayT = 0;
  private elapsed = 0;
  private lastFrame = performance.now();
  private camDist = 7.2;
  private hud: Record<string, HTMLElement> = {};
  private mini: CanvasRenderingContext2D;
  private big: CanvasRenderingContext2D;
  private playing = false;

  constructor(private root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = "game";
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.12, 1400);
    this.input = new Input(this.renderer.domElement);
    this.playerMesh = personMesh("youth", 1);
    this.world.scene.add(this.playerMesh);
    this.playerMesh.position.set(this.px, heightAt(this.px, this.pz), this.pz);
    this.playerMesh.rotation.y = this.yaw;
    this.updateCamera(0.016);

    for (const c of this.world.cars) {
      const mesh = carMesh(c.color);
      const y = heightAt(c.x, c.z);
      mesh.position.set(c.x, y, c.z);
      mesh.rotation.y = c.yaw;
      this.world.scene.add(mesh);
      this.cars.push({ id: c.id, mesh, x: c.x, y, z: c.z, yaw: c.yaw, speed: 0, color: c.color });
    }
    for (const n of this.world.npcs) {
      const mesh = personMesh(n.kind, Math.abs(n.x | 0));
      mesh.position.set(n.x, heightAt(n.x, n.z), n.z);
      this.world.scene.add(mesh);
      this.npcs.push({
        ...n,
        mesh,
        yaw: 0,
        homeX: n.x,
        homeZ: n.z,
        passenger: false,
        approach: false,
      });
    }

    const mini = document.createElement("canvas");
    mini.width = 256;
    mini.height = 256;
    this.mini = mini.getContext("2d")!;
    const big = document.createElement("canvas");
    big.width = 720;
    big.height = 720;
    this.big = big.getContext("2d")!;
    this.mountHud(mini, big);
    window.addEventListener("resize", () => this.resize());
  }

  mount(): void {
    this.root.appendChild(this.renderer.domElement);
    const touch = this.root.querySelector(".touch") as HTMLElement | null;
    if (touch && matchMedia("(pointer: coarse)").matches) {
      touch.classList.add("on");
      bindTouch(this.root, this.input);
    }
    this.loop();
  }

  private mountHud(mini: HTMLCanvasElement, big: HTMLCanvasElement): void {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="hud">
        <div class="top-left">
          <div class="brand">
            <svg class="sun" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="10" stroke="#c41e3a" stroke-width="4"/>
              <path d="M32 8a8 8 0 0 1 0 16M52.78 44a8 8 0 0 1-13.86 8M11.22 44a8 8 0 0 1 13.86 8" stroke="#c41e3a" stroke-width="4" fill="none"/>
            </svg>
            <div>
              <h1 class="title-font">ГӀалгӀай</h1>
              <small>Страна башен</small>
            </div>
          </div>
          <div class="panel ezdel"><div class="row"><span>Эздел</span><span class="ezdel-n">52</span></div><div class="bar"><i class="ezdel-i"></i></div></div>
          <div class="panel quest"><b>Путь</b><p class="quest-p"></p></div>
        </div>
        <div class="location"><p class="name title-font loc-n"></p><p class="sub loc-s">Республика Ингушетия</p></div>
        <div class="minimap-wrap"></div>
        <div class="toast"></div>
        <div class="dialogue panel hidden-d" style="display:none"><div class="who"></div><p></p></div>
        <div class="bottom">
          <div class="panel prompt"></div>
          <div class="speedo panel" style="display:none"><div class="n title-font">0</div><div class="u">км/ч</div></div>
        </div>
      </div>
      <div class="overlay menu-ov">
        <div class="menu">
          <div class="tag">открытый мир Ингушетии</div>
          <h1 class="title-font">ГӀалгӀай</h1>
          <p class="lead">Езди по Магасу — Городу Солнца, по Назрани и в горы Джейраха. Здесь эздел живой: когда входит старший, младшие приподнимаются. Не учебник — дорога.</p>
          <button class="btn start">Выйти в мир</button>
          <div class="help">WASD — идти / ехать · мышь — взгляд · E — машина и разговор · C — сесть / встать · F — поздороваться · M — карта · J — эздел<br/>На телефоне — стик слева и кнопки справа.</div>
        </div>
      </div>
      <div class="overlay hidden journal-ov">
        <div class="book panel">
          <h2 class="title-font">Эздел</h2>
          <div class="journal-body"></div>
          <p class="close-hint">J или Esc — закрыть</p>
        </div>
      </div>
      <div class="overlay hidden map-ov">
        <div class="bigmap panel">
          <h2 class="title-font" style="margin:0 0 8px">ГӀалгӀайче</h2>
        </div>
      </div>
      <div class="touch">
        <div class="stick"></div>
        <div class="tbtn e">E</div>
        <div class="tbtn g">F</div>
        <div class="tbtn c">C</div>
      </div>
    `;
    while (wrap.firstChild) this.root.appendChild(wrap.firstChild);
    this.root.querySelector(".minimap-wrap")!.appendChild(mini);
    this.root.querySelector(".bigmap")!.appendChild(big);
    this.hud.ezdelN = this.root.querySelector(".ezdel-n")!;
    this.hud.ezdelI = this.root.querySelector(".ezdel-i")!;
    this.hud.quest = this.root.querySelector(".quest-p")!;
    this.hud.loc = this.root.querySelector(".loc-n")!;
    this.hud.prompt = this.root.querySelector(".prompt")!;
    this.hud.toast = this.root.querySelector(".toast")!;
    this.hud.dialogue = this.root.querySelector(".dialogue")!;
    this.hud.who = this.root.querySelector(".dialogue .who")!;
    this.hud.line = this.root.querySelector(".dialogue p")!;
    this.hud.speedo = this.root.querySelector(".speedo")!;
    this.hud.speedn = this.root.querySelector(".speedo .n")!;
    this.hud.menu = this.root.querySelector(".menu-ov")!;
    this.hud.journal = this.root.querySelector(".journal-ov")!;
    this.hud.map = this.root.querySelector(".map-ov")!;
    this.hud.journalBody = this.root.querySelector(".journal-body")!;
    this.root.querySelector(".start")!.addEventListener("click", () => this.begin());
  }

  private begin(): void {
    this.playing = true;
    this.hud.menu.classList.add("hidden");
    this.renderer.domElement.requestPointerLock();
    this.say("Дед Юсуп", "Маршалла догӀилда. Пройди землю, как ходили мы. В Магасе сначала посмотри на башню — без башни нет имени.");
  }

  private resize(): void {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  private loop = (): void => {
    requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.elapsed += dt;
    this.handleUi();
    if (this.playing && !this.overlayOpen()) this.update(dt);
    else this.updateCamera(dt);
    this.drawMaps();
    this.renderer.render(this.world.scene, this.camera);
  };

  private overlayOpen(): boolean {
    return !this.hud.journal.classList.contains("hidden") || !this.hud.map.classList.contains("hidden") || !this.hud.menu.classList.contains("hidden");
  }

  private handleUi(): void {
    if (this.input.consume("pause")) {
      if (!this.hud.journal.classList.contains("hidden")) {
        this.hud.journal.classList.add("hidden");
        if (this.playing) this.renderer.domElement.requestPointerLock();
        return;
      }
      if (!this.hud.map.classList.contains("hidden")) {
        this.hud.map.classList.add("hidden");
        if (this.playing) this.renderer.domElement.requestPointerLock();
        return;
      }
      if (this.playing) {
        this.playing = false;
        this.hud.menu.classList.remove("hidden");
        document.exitPointerLock();
      }
      return;
    }
    if (!this.playing) return;
    if (this.input.consume("journal")) this.toggle(this.hud.journal, () => this.fillJournal());
    if (this.input.consume("map")) this.toggle(this.hud.map, () => this.drawMaps());
  }

  private update(dt: number): void {
    const look = this.input.consumeLook();
    this.yaw -= look.x * 0.0022;
    this.pitch = clamp(this.pitch - look.y * 0.002, -0.55, 0.85);

    if (this.carIndex !== null) this.updateCar(dt);
    else this.updateWalk(dt);

    this.updateNpcs(dt);
    this.updateCamera(dt);
    this.updateQuests();
    this.updatePois();
    this.updateRadio(dt);
    this.sayT = Math.max(0, this.sayT - dt);
    if (this.sayT <= 0) this.hud.dialogue.style.display = "none";
    this.paintHud();
  }

  private toggle(el: HTMLElement, onOpen: () => void): void {
    const hide = !el.classList.contains("hidden");
    el.classList.toggle("hidden", hide);
    if (!hide) {
      onOpen();
      document.exitPointerLock();
    } else {
      this.renderer.domElement.requestPointerLock();
    }
  }

  private updateWalk(dt: number): void {
    const nearBench = this.nearBench();
    const axis = this.input.axis();
    if (this.sitting && (this.input.consume("sit") || axis.y > 0.4 || axis.x !== 0)) {
      this.sitting = false;
      if (this.standOpen) {
        this.resolveStand(true);
      }
    } else if (!this.sitting && this.input.consume("sit") && nearBench) {
      this.sitting = true;
      this.vx = 0;
      this.vz = 0;
      this.px = nearBench.x;
      this.pz = nearBench.z;
    } else {
      this.input.consume("sit");
    }

    if (!this.sitting) {
      const speed = this.input.running() ? 12.6 : 7.4;
      const fx = Math.sin(this.yaw);
      const fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw);
      const rz = Math.sin(this.yaw);
      this.vx = (fx * axis.y + rx * axis.x) * speed;
      this.vz = (fz * axis.y + rz * axis.x) * speed;
      this.px += this.vx * dt;
      this.pz += this.vz * dt;
      const res = this.resolve(this.px, this.pz, 0.55);
      this.px = res.x;
      this.pz = res.z;
    }

    this.py = heightAt(this.px, this.pz);
    this.playerMesh.visible = true;
    this.playerMesh.position.set(this.px, this.py, this.pz);
    this.playerMesh.rotation.y = this.yaw;
    if (!this.sitting && (this.vx || this.vz)) {
      this.playerMesh.position.y += Math.abs(Math.sin(this.elapsed * 10)) * 0.05;
    }

    const car = this.nearestCar();
    const npc = this.nearestNpc(7);
    let prompt = "F — поздороваться · C — сесть · E — в машину · M карта · J эздел";
    if (nearBench && !this.sitting) prompt = "C — сесть на скамью. Если войдёт старший — приподнимись.";
    if (this.sitting) prompt = this.standOpen
      ? `Вошёл старший. Приподнимись — C или W.  (${this.standTimer.toFixed(1)} с)`
      : "Ты сидишь. Младшие не остаются сидеть, если входит старший.";
    if (car && dist(this.px, this.pz, car.x, car.z) < 4.2) prompt = "E — сесть в машину";
    if (npc && npc.kind === "elder") prompt = `F — поздороваться с ${npc.name}. Младший здоровается первым.`;
    if (npc?.special === "magomed" && this.questAt("give-ride")) prompt = "E — предложить Магомеду дорогу до Назрани";
    if (npc?.special === "host" && this.questAt("guest")) prompt = "E — войти в кунацкую как гость";
    if (npc?.special === "grandpa" && this.questAt("home")) prompt = "E — вернуться к деду";
    this.hud.prompt.textContent = prompt;

    if (this.input.consume("interact")) {
      if (npc?.special === "magomed" && this.quest >= questIndex("give-ride")) this.pickMagomed();
      else if (npc?.special === "host" && this.quest >= questIndex("guest")) this.doGuest();
      else if (npc?.special === "grandpa" && this.quest >= questIndex("home")) this.finish();
      else if (car && dist(this.px, this.pz, car.x, car.z) < 4.2) this.enterCar(this.cars.indexOf(car));
    }
    if (this.input.consume("greet")) this.tryGreet();
  }

  private updateCar(dt: number): void {
    const car = this.cars[this.carIndex!];
    const axis = this.input.axis();
    const road = onRoad(car.x, car.z);
    const mountain = car.z > 80;
    const max = road ? (mountain ? 34 : 46) : mountain ? 16 : 24;
    const acc = axis.y * (axis.y > 0 ? 26 : 34);
    car.speed += acc * dt;
    car.speed *= this.input.brake() ? 0.9 : 0.992;
    car.speed = clamp(car.speed, -12, max);
    const steer = axis.x * dt * (1.9 - Math.min(1.2, Math.abs(car.speed) * 0.03)) * Math.sign(car.speed || 1) * Math.min(1, Math.abs(car.speed) / 6);
    car.yaw -= steer;
    car.x += Math.sin(car.yaw) * car.speed * dt;
    car.z += -Math.cos(car.yaw) * car.speed * dt;
    const hit = this.resolve(car.x, car.z, 1.6);
    if (hit.x !== car.x || hit.z !== car.z) car.speed *= 0.35;
    car.x = hit.x;
    car.z = hit.z;
    car.y = heightAt(car.x, car.z);
    car.mesh.position.set(car.x, car.y, car.z);
    car.mesh.rotation.y = car.yaw;
    const sl = heightAt(car.x - 1.2, car.z);
    const sr = heightAt(car.x + 1.2, car.z);
    car.mesh.rotation.z = clamp((sl - sr) * 0.08, -0.15, 0.15);
    this.px = car.x;
    this.pz = car.z;
    this.py = car.y;
    this.yaw = car.yaw;
    this.playerMesh.visible = false;

    for (const n of this.npcs) {
      if (n.passenger || n.kind !== "elder") continue;
      if (dist(car.x, car.z, n.x, n.z) < 1.8 && Math.abs(car.speed) > 8) {
        car.speed *= 0.2;
        this.addEzdel(-16);
        this.say(n.name, "Эй. Дорогу старшему. Не гони на живого человека.");
      }
    }

    this.hud.speedo.style.display = "block";
    this.hud.speedn.textContent = String(Math.abs(car.speed * 4.2) | 0);

    let prompt = "E — выйти · пробел — тормоз";
    const mag = this.npcs.find((n) => n.special === "magomed");
    if (mag && !this.magomedInCar && dist(car.x, car.z, mag.x, mag.z) < 6 && Math.abs(car.speed) < 3) {
      prompt = "E — подвезти Магомеда до базара Назрани";
    }
    if (this.magomedInCar && dist(car.x, car.z, NAZRAN.x + 18, NAZRAN.z + 12) < 18) {
      prompt = "E — высадить Магомеда на базаре";
    }
    this.hud.prompt.textContent = prompt;

    if (this.input.consume("interact")) {
      if (mag && !this.magomedInCar && dist(car.x, car.z, mag.x, mag.z) < 6 && Math.abs(car.speed) < 4) this.pickMagomed();
      else if (this.magomedInCar && dist(car.x, car.z, NAZRAN.x + 18, NAZRAN.z + 12) < 20) this.dropMagomed();
      else this.exitCar();
    }
    this.input.consume("greet");
    this.input.consume("sit");
  }

  private enterCar(i: number): void {
    this.carIndex = i;
    this.sitting = false;
    this.toast("Двигатель живой. По Ингушетии удобнее ехать, чем идти.");
  }

  private exitCar(): void {
    const car = this.cars[this.carIndex!];
    this.px = car.x + Math.cos(car.yaw) * 2.4;
    this.pz = car.z + Math.sin(car.yaw) * 2.4;
    this.carIndex = null;
    this.playerMesh.visible = true;
    this.hud.speedo.style.display = "none";
  }

  private pickMagomed(): void {
    const mag = this.npcs.find((n) => n.special === "magomed");
    if (!mag) return;
    this.magomedInCar = true;
    mag.passenger = true;
    mag.mesh.visible = false;
    this.addEzdel(10);
    this.say(mag.name, pick(NPC_LINES.rideThanks));
    this.completeIf("give-ride");
  }

  private dropMagomed(): void {
    const mag = this.npcs.find((n) => n.special === "magomed");
    if (!mag) return;
    mag.passenger = false;
    mag.x = NAZRAN.x + 10;
    mag.z = NAZRAN.z + 8;
    mag.homeX = mag.x;
    mag.homeZ = mag.z;
    mag.mesh.visible = true;
    mag.mesh.position.set(mag.x, heightAt(mag.x, mag.z), mag.z);
    this.magomedInCar = false;
    this.magomedDropped = true;
    this.addEzdel(8);
    this.say(mag.name, "Здесь внук. Ты не оставил старшего на обочине. Это яхь.");
    this.completeIf("bazaar");
  }

  private doGuest(): void {
    this.guestDone = true;
    this.px = this.world.guestSpot.x;
    this.pz = this.world.guestSpot.z;
    this.sitting = true;
    this.addEzdel(12);
    this.say("Хозяин кунацкой", pick(NPC_LINES.guest));
    this.completeIf("guest");
  }

  private finish(): void {
    this.say("Дед Юсуп", pick(NPC_LINES.grandpaEnd));
    this.completeIf("home");
    this.addEzdel(20);
    this.toast("Ты эзди — не потому что доехал, а потому что встал вовремя.");
  }

  private tryGreet(): void {
    const n = this.nearestNpc(7);
    if (!n) return;
    const fx = Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const dx = n.x - this.px;
    const dz = n.z - this.pz;
    const len = Math.hypot(dx, dz) || 1;
    if (fx * dx + fz * dz < 0.15 * len) {
      this.toast("Повернись к человеку. Младший смотрит, когда здоровается.");
      return;
    }
    if (this.greeted.has(n.name)) {
      this.say(n.name, "Мы уже говорили. Иди своей дорогой.");
      return;
    }
    this.greeted.add(n.name);
    if (n.kind === "elder") {
      this.greetCount += 1;
      this.addEzdel(6);
      this.say(n.name, pick(NPC_LINES.greetElder));
      if (this.greetCount >= 3) this.completeIf("marshal");
    } else {
      this.say(n.name, pick(NPC_LINES.greetYouth));
      this.addEzdel(2);
    }
  }

  private updateNpcs(dt: number): void {
    const elderNearSit = this.sitting
      ? this.npcs
          .filter((n) => n.kind === "elder" && !n.passenger)
          .sort((a, b) => dist(this.px, this.pz, a.x, a.z) - dist(this.px, this.pz, b.x, b.z))[0]
      : undefined;

    for (const n of this.npcs) {
      if (n.passenger) continue;
      if (this.sitting && elderNearSit === n && dist(this.px, this.pz, n.x, n.z) < 42) {
        n.approach = true;
      }
      if (n.approach && this.sitting) {
        const d = dist(this.px, this.pz, n.x, n.z);
        if (d > 2.8) {
          n.x += ((this.px - n.x) / d) * dt * 2.1;
          n.z += ((this.pz - n.z) / d) * dt * 2.1;
        }
      } else {
        n.approach = false;
        const t = this.elapsed * 0.25 + n.homeX;
        n.x = n.homeX + Math.cos(t) * n.wander * 0.35;
        n.z = n.homeZ + Math.sin(t * 0.8) * n.wander * 0.35;
      }
      n.yaw = Math.atan2(this.px - n.x, -(this.pz - n.z));
      n.mesh.position.set(n.x, heightAt(n.x, n.z), n.z);
      n.mesh.rotation.y = n.yaw;
    }

    if (this.sitting && elderNearSit && dist(this.px, this.pz, elderNearSit.x, elderNearSit.z) < 8.5) {
      if (!this.standOpen && !this.stood) {
        this.standOpen = true;
        this.standTimer = 5.2;
        this.say(elderNearSit.name, "КӀонах...");
      }
    }
    if (this.standOpen) {
      this.standTimer -= dt;
      if (this.standTimer <= 0) this.resolveStand(false);
    }
  }

  private resolveStand(ok: boolean): void {
    this.standOpen = false;
    const elder = this.npcs.find((n) => n.approach && n.kind === "elder");
    if (ok) {
      this.stood = true;
      this.addEzdel(14);
      this.say(elder?.name ?? "Старший", pick(NPC_LINES.standOk));
      this.completeIf("stand-up");
    } else {
      this.addEzdel(-18);
      this.say(elder?.name ?? "Старший", pick(NPC_LINES.standFail));
      this.sitting = false;
    }
  }

  private updateCamera(dt: number): void {
    const targetDist = this.carIndex !== null ? 11.5 : this.sitting ? 4.6 : 7.2;
    this.camDist = lerp(this.camDist, targetDist, 1 - Math.pow(0.001, dt));
    const headY = this.py + (this.carIndex !== null ? 1.6 : 1.55);
    const back = this.camDist * Math.cos(this.pitch);
    const up = this.camDist * Math.sin(this.pitch);
    let cx = this.px - Math.sin(this.yaw) * back;
    let cz = this.pz + Math.cos(this.yaw) * back;
    let cy = headY + up + 0.4;
    const ground = heightAt(cx, cz) + 0.8;
    if (cy < ground) cy = ground;
    this.camPos.set(cx, cy, cz);
    this.camera.position.lerp(this.camPos, 1 - Math.pow(0.0002, dt));
    this.camLook.set(this.px, headY, this.pz);
    this.camera.lookAt(this.camLook);
  }

  private updateQuests(): void {
    const q = QUESTS[this.quest];
    if (!q) return;
    if (q.id === "sun-city" && dist(this.px, this.pz, MAGAS.x, MAGAS.z) < 24) this.completeIf("sun-city");
    if (q.id === "nine-towers" && dist(this.px, this.pz, NAZRAN.x + 96, NAZRAN.z + 118) < 26) this.completeIf("nine-towers");
    if (q.id === "to-mountains" && (this.pz > 240 || dist(this.px, this.pz, ARMKHI.x, ARMKHI.z) < 30 || dist(this.px, this.pz, DJEYRAKH.x, DJEYRAKH.z) < 28)) {
      this.completeIf("to-mountains");
    }
    if (q.id === "egikal" && dist(this.px, this.pz, EGIKAL.x, EGIKAL.z) < 34) this.completeIf("egikal");
    if (q.id === "vovnushki" && dist(this.px, this.pz, VOVNUSHKI.x, VOVNUSHKI.z) < 32) this.completeIf("vovnushki");
    if (q.id === "stand-up" && this.stood) this.completeIf("stand-up");
    if (q.id === "marshal" && this.greetCount >= 3) this.completeIf("marshal");
    if (q.id === "give-ride" && this.magomedInCar) this.completeIf("give-ride");
    if (q.id === "bazaar" && this.magomedDropped) this.completeIf("bazaar");
    if (q.id === "guest" && this.guestDone) this.completeIf("guest");
  }

  private completeIf(id: QuestId): void {
    const i = questIndex(id);
    if (this.quest !== i) return;
    this.toast(QUESTS[i].title);
    this.say("Путь", QUESTS[i].done);
    this.quest = Math.min(QUESTS.length, i + 1);
    this.addEzdel(8);
  }

  private questAt(id: QuestId): boolean {
    return this.quest === questIndex(id);
  }

  private updatePois(): void {
    const region = regionName(this.px, this.pz);
    if (region !== this.lastRegion) {
      this.lastRegion = region;
      this.hud.loc.textContent = region;
    }
    for (const p of POIS) {
      if (this.poiSeen.has(p.id)) continue;
      if (dist(this.px, this.pz, p.x, p.z) < p.r) {
        this.poiSeen.add(p.id);
        this.toast(p.ingush ? `${p.name} · ${p.ingush}` : p.name);
      }
    }
  }

  private updateRadio(dt: number): void {
    if (this.carIndex === null) return;
    this.radioT += dt;
    if (this.radioT > 28) {
      this.radioT = 0;
      this.radioI = (this.radioI + 1) % RADIO.length;
      this.say("Дорога", RADIO[this.radioI]);
    }
  }

  private paintHud(): void {
    this.hud.ezdelN.textContent = String(Math.round(this.ezdel));
    (this.hud.ezdelI as HTMLElement).style.width = `${clamp(this.ezdel, 0, 100)}%`;
    const q = QUESTS[this.quest];
    this.hud.quest.textContent = q ? q.goal : "Земля открыта. Езди, как знаешь, и не теряй эздел.";
  }

  private fillJournal(): void {
    const done = QUESTS.slice(0, this.quest)
      .map((q) => `<article><h3>${q.title}</h3><p>${q.done}</p></article>`)
      .join("");
    const lore = CODEX.map((c) => `<article><h3>${c.title}</h3><p>${c.body}</p></article>`).join("");
    this.hud.journalBody.innerHTML = `${done}<h2 class="title-font">Слова</h2>${lore}`;
  }

  private addEzdel(n: number): void {
    this.ezdel = clamp(this.ezdel + n, 0, 100);
  }

  private say(who: string, line: string): void {
    this.hud.who.textContent = who;
    this.hud.line.textContent = line;
    this.hud.dialogue.style.display = "block";
    this.sayT = 7.5;
  }

  private toast(t: string): void {
    this.hud.toast.textContent = t;
    this.hud.toast.classList.add("show");
    setTimeout(() => this.hud.toast.classList.remove("show"), 2600);
  }

  private nearBench(): Bench | null {
    let best: Bench | null = null;
    let bd = 3.8;
    for (const b of this.world.benches) {
      const d = dist(this.px, this.pz, b.x, b.z);
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return best;
  }

  private nearestCar(): Car | null {
    let best: Car | null = null;
    let bd = 6;
    for (const c of this.cars) {
      const d = dist(this.px, this.pz, c.x, c.z);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  private nearestNpc(r: number): Npc | null {
    let best: Npc | null = null;
    let bd = r;
    for (const n of this.npcs) {
      if (n.passenger) continue;
      const d = dist(this.px, this.pz, n.x, n.z);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  private resolve(x: number, z: number, r: number): { x: number; y?: number; z: number } {
    x = clamp(x, WORLD.minX + 8, WORLD.maxX - 8);
    z = clamp(z, WORLD.minZ + 8, WORLD.maxZ - 8);
    for (const c of this.world.colliders) {
      const nx = clamp(x, c.minX, c.maxX);
      const nz = clamp(z, c.minZ, c.maxZ);
      const dx = x - nx;
      const dz = z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        const d = Math.sqrt(d2) || 0.0001;
        const p = r - d;
        x += (dx / d) * p;
        z += (dz / d) * p;
      }
    }
    return { x, z };
  }

  private drawMaps(): void {
    this.paintMap(this.mini, 256, true);
    this.paintMap(this.big, 720, false);
  }

  private paintMap(ctx: CanvasRenderingContext2D, size: number, mini: boolean): void {
    const w = WORLD.maxX - WORLD.minX;
    const d = WORLD.maxZ - WORLD.minZ;
    const sx = (x: number) => ((x - WORLD.minX) / w) * size;
    const sz = (z: number) => ((z - WORLD.minZ) / d) * size;
    ctx.fillStyle = "#1b3a28";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#4d6a3a";
    ctx.fillRect(0, size * 0.42, size, size);
    ctx.fillStyle = "#8a8f86";
    ctx.beginPath();
    ctx.arc(sx(MAGAS.x), sz(MAGAS.z), mini ? 10 : 22, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#6a5344";
    ctx.beginPath();
    ctx.arc(sx(NAZRAN.x), sz(NAZRAN.z), mini ? 12 : 28, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#cfc6b0";
    for (const p of [EGIKAL, VOVNUSHKI, ARMKHI, DJEYRAKH]) {
      ctx.fillRect(sx(p.x) - 2, sz(p.z) - 2, 4, 4);
    }
    ctx.fillStyle = "#e6c56a";
    ctx.beginPath();
    ctx.arc(sx(this.px), sz(this.pz), mini ? 4 : 6, 0, 7);
    ctx.fill();
    if (!mini) {
      ctx.fillStyle = "#f4efe4";
      ctx.font = "16px Manrope";
      ctx.fillText("Магас", sx(MAGAS.x) - 20, sz(MAGAS.z) - 16);
      ctx.fillText("Назрань", sx(NAZRAN.x) - 24, sz(NAZRAN.z) - 18);
      ctx.fillText("Джейрах", sx(DJEYRAKH.x) - 16, sz(DJEYRAKH.z) - 10);
      ctx.fillText("Эгикал", sx(EGIKAL.x) - 12, sz(EGIKAL.z) - 8);
      ctx.fillText("Вовнушки", sx(VOVNUSHKI.x) - 18, sz(VOVNUSHKI.z) - 8);
    }
  }
}

function questIndex(id: QuestId): number {
  return QUESTS.findIndex((q) => q.id === id);
}

function pick(arr: string[]): string {
  return arr[Math.floor(Math.random() * arr.length)];
}
