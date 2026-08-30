export class Input {
  readonly keys = new Set<string>();
  mx = 0;
  my = 0;
  lookX = 0;
  lookY = 0;
  locked = false;
  touchSteer = { x: 0, y: 0 };
  touchActive = false;
  interact = false;
  greet = false;
  sit = false;
  map = false;
  journal = false;
  pause = false;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
      if (["KeyM", "KeyJ", "KeyE", "KeyF", "KeyC", "Escape", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "KeyE") this.interact = true;
      if (e.code === "KeyF") this.greet = true;
      if (e.code === "KeyC") this.sit = true;
      if (e.code === "KeyM") this.map = true;
      if (e.code === "KeyJ") this.journal = true;
      if (e.code === "Escape") this.pause = true;
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    canvas.addEventListener("click", () => {
      if (!this.locked) canvas.requestPointerLock();
    });
    document.addEventListener("pointerlockchange", () => {
      this.locked = document.pointerLockElement === canvas;
    });
    document.addEventListener("mousemove", (e) => {
      if (!this.locked) return;
      this.lookX += e.movementX;
      this.lookY += e.movementY;
    });
  }

  axis(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y -= 1;
    if (this.touchActive) {
      x += this.touchSteer.x;
      y += -this.touchSteer.y;
    }
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    return { x, y };
  }

  running(): boolean {
    return this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
  }

  brake(): boolean {
    return this.keys.has("Space");
  }

  consumeLook(): { x: number; y: number } {
    const o = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return o;
  }

  consume(flag: "interact" | "greet" | "sit" | "map" | "journal" | "pause"): boolean {
    const v = this[flag];
    this[flag] = false;
    return v;
  }
}

export function bindTouch(root: HTMLElement, input: Input): void {
  const stick = root.querySelector(".stick") as HTMLElement | null;
  if (!stick) return;
  const set = (e: TouchEvent, end = false) => {
    if (end || !e.touches.length) {
      input.touchActive = false;
      input.touchSteer.x = 0;
      input.touchSteer.y = 0;
      return;
    }
    const t = e.touches[0];
    const r = stick.getBoundingClientRect();
    const x = (t.clientX - r.left) / r.width * 2 - 1;
    const y = (t.clientY - r.top) / r.height * 2 - 1;
    input.touchActive = true;
    input.touchSteer.x = Math.max(-1, Math.min(1, x));
    input.touchSteer.y = Math.max(-1, Math.min(1, y));
  };
  stick.addEventListener("touchstart", (e) => {
    e.preventDefault();
    set(e);
  }, { passive: false });
  stick.addEventListener("touchmove", (e) => {
    e.preventDefault();
    set(e);
  }, { passive: false });
  stick.addEventListener("touchend", (e) => {
    e.preventDefault();
    set(e, true);
  });
  const bindBtn = (sel: string, fn: () => void) => {
    const el = root.querySelector(sel);
    el?.addEventListener("touchstart", (e) => {
      e.preventDefault();
      fn();
    });
  };
  bindBtn(".tbtn.e", () => {
    input.interact = true;
  });
  bindBtn(".tbtn.g", () => {
    input.greet = true;
  });
  bindBtn(".tbtn.c", () => {
    input.sit = true;
  });
}
