import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Meteorite, Site } from "../data";
import { toVector } from "../geo";
import { Earth, type Outlines } from "./earth";
import { Fall } from "./fall";
import { Markers, type Filter } from "./markers";

const MIN = 1.28, MAX = 6.8;
const NORTH = new Vector3(0, 1, 0);
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

interface Move {
  t: number; seconds: number;
  fromPosition: Vector3; toPosition: Vector3;
  fromTarget: Vector3; toTarget: Vector3;
  fromUp: Vector3; toUp: Vector3;
  done: () => void;
}

export interface FallRequest { from: number; pieces: number; seconds: number }

export class Globe {
  onHover: (site: Site | null, x: number, y: number) => void = () => {};
  onSelect: (site: Site) => void = () => {};
  /** Called every frame with the selected site's place on screen, or null when out of sight. */
  onTrack: (at: { x: number; y: number } | null) => void = () => {};

  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(36, 1, 0.01, 30);
  private readonly controls: OrbitControls;
  private readonly earth = new Earth();
  private markers?: Markers;
  private fall?: Fall;
  private endFall?: () => void;
  private move?: Move;
  private selected: Vector3 | null = null;
  private last = 0;
  private heading: Vector3 | null = null;
  private dim = 1;
  /** Room taken by the interface, in pixels; the globe is centred in what is left. */
  private inset = { left: 0, right: 0, top: 0, bottom: 0 };
  private shift = { x: 0, y: 0 };
  private hoverAt: { x: number; y: number } | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly calm: () => boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene.add(this.earth.object);
    // A tall screen needs more distance to show the whole globe.
    toVector(27, 24, innerWidth < innerHeight ? 6 : 4, this.camera.position);
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, {
      enablePan: false, enableDamping: true, dampingFactor: 0.07, minDistance: MIN, maxDistance: MAX,
      autoRotate: !calm(), autoRotateSpeed: 0.28,
    });
    this.controls.addEventListener("start", () => { this.controls.autoRotate = false; this.heading = null; });
    this.bindPointer();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  async loadSurface(base: string) {
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    await this.earth.loadRelief(`${base}textures/relief-4k.webp`, anisotropy);
    const roomy = this.renderer.capabilities.maxTextureSize >= 8192 && matchMedia("(min-width: 900px)").matches;
    if (roomy) setTimeout(() => void this.earth.loadRelief(`${base}textures/relief-8k.webp`, anisotropy).catch(() => {}), 2500);
  }

  addOutlines(o: Outlines) { this.earth.addOutlines(o); }

  setSites(sites: Site[]) {
    this.markers = new Markers(sites);
    this.scene.add(...this.markers.objects);
  }

  filter(f: Filter) { this.markers?.filter(f); }

  setYear(year: number | null, flash = false) { this.markers?.setYear(year, flash); }

  /** Steps back to show the whole globe from where it is, or from above a longitude. */
  overview(lon?: number) {
    this.stopFall();
    this.controls.autoRotate = false;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const room = Math.min(w, h - this.inset.top - this.inset.bottom) * 0.94;
    // Distance at which a sphere of radius 1 fills the free room.
    const half = Math.atan(Math.tan((this.camera.fov * Math.PI) / 360) * (room / h));
    const at = Math.atan2(this.camera.position.x, this.camera.position.z) * (180 / Math.PI);
    void this.go(toVector(20, lon ?? at, Math.min(MAX, 1 / Math.sin(half))), new Vector3(), 1.2);
  }

  /** Turns gently towards a place until the visitor takes over; null lets go. */
  follow(at: { lat: number; lon: number }[] | null, weight = 0.3) {
    if (!at) { this.heading = null; return; }
    if (this.calm()) return;
    const mean = at.reduce((v, p) => v.add(toVector(p.lat, p.lon)), new Vector3()).normalize();
    this.heading = (this.heading ?? this.camera.position.clone().normalize()).lerp(mean, weight).normalize();
  }

  setInset(inset: Partial<Globe["inset"]>) { Object.assign(this.inset, inset); }

  select(m: Meteorite | null) { this.selected = m ? toVector(m.lat, m.lon, 1.0015) : null; }

  /** Turns the globe to a place. Resolves on arrival. */
  flyTo(lat: number, lon: number, distance = 2.3): Promise<void> {
    this.stopFall();
    this.controls.autoRotate = false;
    return this.go(toVector(lat, lon, distance), new Vector3(), 1.3);
  }

  /** Plays the fall, then settles above the site. Resolves when the stone is down or it was skipped. */
  async playFall(m: Meteorite, o: FallRequest): Promise<void> {
    this.stopFall();
    this.controls.autoRotate = false;
    const site = toVector(m.lat, m.lon);
    const fall = new Fall({ ...o, site, mass: m.mass, seed: m.id }, this.earth.glow);
    const view = fall.watchFrom(this.camera);
    let over = false, end = () => {};
    const ended = new Promise<void>((resolve) => (end = () => { over = true; resolve(); }));
    this.endFall = end;
    await Promise.race([this.go(view.position, view.target, 1.6, site), ended]);
    if (!over) {
      this.fall = fall;
      this.scene.add(fall.object);
      await ended;
    }
    fall.dispose();
    // A newer fall may already have taken over.
    if (this.fall === fall) this.fall = undefined;
    if (this.endFall === end) this.endFall = undefined;
  }

  get falling() { return this.endFall !== undefined; }

  stopFall() { this.endFall?.(); }

  private go(position: Vector3, target: Vector3, seconds: number, up = NORTH): Promise<void> {
    this.move?.done();
    return new Promise((resolve) => {
      const done = () => { this.move = undefined; this.controls.enabled = target.lengthSq() === 0; resolve(); };
      this.controls.enabled = false;
      this.move = {
        t: 0, seconds: this.calm() ? 0.001 : seconds, done,
        fromPosition: this.camera.position.clone(), toPosition: position,
        fromTarget: this.controls.target.clone(), toTarget: target,
        fromUp: this.camera.up.clone(), toUp: up,
      };
    });
  }

  private step(dt: number) {
    const m = this.move;
    if (!m) return;
    m.t = Math.min(1, m.t + dt / m.seconds);
    const k = smooth(m.t);
    // Travel along the sphere, not through it.
    const a = m.fromPosition.clone().normalize(), b = m.toPosition.clone().normalize();
    const angle = a.angleTo(b);
    const axis = a.clone().cross(b);
    if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0);
    a.applyAxisAngle(axis.normalize(), angle * k);
    const r = m.fromPosition.length() + (m.toPosition.length() - m.fromPosition.length()) * k;
    const lift = Math.sin(k * Math.PI) * Math.min(0.6, angle * 0.3);
    this.camera.position.copy(a.multiplyScalar(r + lift));
    this.controls.target.lerpVectors(m.fromTarget, m.toTarget, k);
    // A fall is watched with the local sky up; everything else keeps north up.
    this.camera.up.lerpVectors(m.fromUp, m.toUp, k);
    if (this.camera.up.lengthSq() < 1e-4) this.camera.up.copy(m.toUp);
    this.camera.up.normalize();
    if (m.t >= 1) m.done();
  }

  private frame(now: number) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0);
    this.last = now;
    this.step(dt);
    if (this.heading && !this.move && !this.falling) {
      const p = this.camera.position, turn = Math.atan2(this.heading.x, this.heading.z) - Math.atan2(p.x, p.z);
      p.applyAxisAngle(NORTH, Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 0.9));
    }
    if (this.controls.enabled) {
      this.controls.rotateSpeed = 0.75 * Math.min(1, (this.camera.position.length() - 1) / 1.6 + 0.08);
      this.controls.update();
    } else this.camera.lookAt(this.controls.target);

    if (this.fall) {
      const h = this.renderer.domElement.height;
      const alive = this.fall.update(dt, h / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));
      const s = this.fall.shake * 0.006;
      if (s > 0.0001) this.camera.position.add(new Vector3().randomDirection().multiplyScalar(s * 0.3));
      if (!alive) this.endFall?.();
    }
    this.dim += ((this.falling ? 0 : 1) - this.dim) * Math.min(1, dt * 5);
    this.applyInset(dt);
    this.camera.updateMatrixWorld();
    const key = new Vector3(-0.55, 0.6, 0.58).applyQuaternion(this.camera.quaternion).normalize();
    this.earth.setKey(key);
    this.markers?.update(this.camera.position.length(), this.renderer.getPixelRatio(), this.dim, now / 1000);
    this.hover();
    this.track();
    this.renderer.render(this.scene, this.camera);
  }

  /** Slides the view so the globe sits in the free part of the screen. */
  private applyInset(dt: number) {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    // The panels are hidden during a fall, so the whole screen is free.
    const free = this.falling ? 0 : 0.5;
    const x = (this.inset.right - this.inset.left) * free, y = (this.inset.bottom - this.inset.top) * free;
    const k = this.calm() ? 1 : Math.min(1, dt * 5);
    this.shift.x += (x - this.shift.x) * k;
    this.shift.y += (y - this.shift.y) * k;
    this.camera.setViewOffset(w, h, this.shift.x, this.shift.y, w, h);
  }

  private track() {
    if (!this.selected || this.falling || this.selected.dot(this.camera.position) < 1.03) return this.onTrack(null);
    const v = this.selected.clone().project(this.camera);
    this.onTrack({ x: ((v.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - v.y) / 2) * this.canvas.clientHeight });
  }

  private pickAt(x: number, y: number, touch: boolean) {
    return this.markers?.pick(x, y, this.canvas.clientWidth, this.canvas.clientHeight, this.camera, touch ? 24 : 11) ?? null;
  }

  private hover() {
    if (!this.hoverAt || this.falling) return;
    const { x, y } = this.hoverAt;
    this.hoverAt = null;
    const site = this.pickAt(x, y, false);
    this.canvas.style.cursor = site ? "pointer" : "grab";
    this.onHover(site, x, y);
  }

  private bindPointer() {
    let down: { x: number; y: number; at: number } | null = null;
    this.canvas.addEventListener("pointerdown", (e) => (down = { x: e.offsetX, y: e.offsetY, at: e.timeStamp }));
    this.canvas.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse" && e.buttons === 0) this.hoverAt = { x: e.offsetX, y: e.offsetY };
    });
    this.canvas.addEventListener("pointerleave", () => this.onHover(null, 0, 0));
    this.canvas.addEventListener("pointerup", (e) => {
      const start = down;
      down = null;
      if (!start || Math.hypot(e.offsetX - start.x, e.offsetY - start.y) > 6 || e.timeStamp - start.at > 600) return;
      if (this.falling) return this.stopFall();
      const site = this.pickAt(e.offsetX, e.offsetY, e.pointerType !== "mouse");
      if (site) { this.onHover(null, 0, 0); this.onSelect(site); }
    });
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 46 : 36;
    this.camera.updateProjectionMatrix();
  }
}

