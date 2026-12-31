import {
  ACESFilmicToneMapping, AmbientLight, Box3, BufferAttribute, Color, DirectionalLight, IcosahedronGeometry,
  Mesh, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer, type Object3D,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Meteorite } from "./data";

/** NASA sample that best stands in for a class, or null when none of the scans is close enough. */
export function scanFor(m: Pick<Meteorite, "kind" | "class">): string | null {
  switch (m.kind) {
    case "vesta": return /^Eucrite/i.test(m.class) ? "GRO17049-0" : "LAR12326-32";
    case "iron": return "GRO17102-0";
    case "martian": return "ALH84001-55";
    case "lunar": return "MIL090036-35";
    case "carbonaceous":
      return /^CK/.test(m.class) ? "GRO17059-0" : /^C[BH]/.test(m.class) ? "MIL07411-0" : "LON94102-37";
    default: return null;
  }
}

export const sampleName = (id: string) => id.replace(/^([A-Z]+)(\d+)-(\d+)$/, "$1 $2,$3");

const hash = (x: number, y: number, z: number, seed: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const fade = (t: number) => t * t * (3 - 2 * t);
function noise(p: Vector3, scale: number, seed: number) {
  const x = p.x * scale, y = p.y * scale, z = p.z * scale;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (i: number, j: number, k: number) => hash(xi + i, yi + j, zi + k, seed);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/** A stone with a dark fusion crust, thumbprint-like hollows and one broken face showing the inside. */
function makeStone(m: Meteorite): Mesh {
  const seed = m.id;
  const geometry = mergeVertices(new IcosahedronGeometry(1, 110).deleteAttribute("uv").deleteAttribute("normal"));
  const pos = geometry.getAttribute("position") as BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const rnd = (i: number) => hash(i, 7, 13, seed);
  const direction = (i: number) => new Vector3(rnd(i) - 0.5, rnd(i + 1) - 0.5, rnd(i + 2) - 0.5).normalize();
  // Flat faces left by breaking up, worn round by the flight.
  const faces = Array.from({ length: 9 }, (_, i) => ({ n: direction(i * 3 + 10), d: 0.66 + rnd(i + 60) * 0.26 }));
  const broken = { n: new Vector3(0.45, 0.3, 0.85).normalize(), d: 0.6 };
  const stretch = new Vector3(1.05 + rnd(1) * 0.3, 0.78 + rnd(2) * 0.2, 0.9 + rnd(3) * 0.2);
  const metal = m.kind === "stonyIron";
  const inside = new Color(metal ? "#77796f" : m.kind === "achondrite" ? "#8f8b7e" : "#6f6a5f");
  const bead = new Color(metal ? "#7f8a1f" : "#a79c86"), dark = new Color("#38342d"), shine = new Color("#d9d5c6");
  const crust = new Color("#181512"), worn = new Color("#3a2a20");
  const p = new Vector3(), dir = new Vector3(), c = new Color();
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    let r = 1;
    for (const f of faces) {
      const k = dir.dot(f.n);
      if (k > 0) r = Math.min(r, f.d / k + 0.02);
    }
    r += Math.abs(noise(dir, 3.1, seed) - 0.5) * 0.16 + (noise(dir, 7, seed + 1) - 0.5) * 0.035 - 0.05;
    const toward = dir.dot(broken.n);
    let cut = 9;
    if (toward > 0) {
      // Sampled in space, not by direction, so the grain is not stretched towards the middle.
      p.copy(dir).multiplyScalar(broken.d / toward);
      cut = broken.d / toward + (noise(p, 3.5, seed + 5) - 0.5) * 0.17 + (noise(p, 11, seed + 8) - 0.5) * 0.06 + (noise(p, 34, seed + 9) - 0.5) * 0.018;
    }
    const open = cut < r;
    if (open) r = cut;
    p.copy(dir).multiplyScalar(r);
    if (open) {
      const size = metal ? 11 : 21;
      const beads = noise(p, size, seed + 3), veins = Math.abs(noise(p, 6, seed + 4) - 0.5);
      c.copy(inside).lerp(bead, clamp((beads - 0.58) * 7) * 0.8).lerp(dark, clamp((0.36 - beads) * 6) * 0.6);
      if (veins < 0.012) c.lerp(dark, 0.6);
      if (noise(p, 47, seed + 6) > 0.86) c.lerp(shine, 0.65);
      c.multiplyScalar(0.5 + noise(p, 60, seed + 7) * 0.36);
    } else {
      // A thin rim of crust thins out next to the break.
      r += (noise(p, 24, seed + 2) - 0.5) * 0.012 + (noise(p, 58, seed + 10) - 0.5) * 0.007;
      p.copy(dir).multiplyScalar(r);
      c.copy(crust).lerp(worn, clamp((noise(p, 3.4, seed + 6) - 0.5) * 2.2) + (cut - r < 0.03 ? 0.4 : 0));
      c.multiplyScalar(0.75 + noise(p, 52, seed + 7) * 0.6);
    }
    p.multiply(stretch);
    pos.setXYZ(i, p.x, p.y, p.z);
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: metal ? 0.55 : 0.82, metalness: metal ? 0.35 : 0.02 }));
}

export interface Specimen { scan: string | null; widthCm: number | null }

/** One viewer is kept for the whole visit: browsers limit the number of WebGL contexts. */
export class StoneViewer {
  readonly canvas = document.createElement("canvas");
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 50);
  private readonly controls: OrbitControls;
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly cache = new Map<string, Promise<{ object: Object3D; widthCm: number }>>();
  private current: Object3D | null = null;
  private ticket = 0;

  constructor(private readonly calm: () => boolean) {
    this.renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.32;
    pmrem.dispose();
    const key = new DirectionalLight("#fff1dc", 3.4), rim = new DirectionalLight("#cfe0a8", 1.5);
    key.position.set(-2.4, 3, 2.6);
    rim.position.set(3, 0.6, -2.6);
    this.scene.add(key, rim, new AmbientLight("#ffffff", 0.12));
    this.camera.position.set(0.6, 0.7, 4.7);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enablePan: false, enableDamping: true, minDistance: 2.3, maxDistance: 6.5, autoRotateSpeed: 1.1 });
    this.controls.addEventListener("start", () => (this.controls.autoRotate = false));
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    // Drawing stops by itself while the canvas is off screen.
    new IntersectionObserver(([e]) => this.renderer.setAnimationLoop(e.isIntersecting ? () => this.draw() : null)).observe(this.canvas);
  }

  async show(m: Meteorite): Promise<Specimen> {
    const ticket = ++this.ticket;
    this.swap(null);
    const scan = scanFor(m);
    const { object, widthCm } = scan ? await this.load(scan) : { object: makeStone(m), widthCm: null };
    if (ticket === this.ticket) {
      this.swap(object);
      this.camera.position.set(0.6, 0.7, 4.7);
      this.controls.autoRotate = !this.calm();
    }
    return { scan, widthCm };
  }

  private load(id: string) {
    let hit = this.cache.get(id);
    if (!hit) {
      hit = this.loader.loadAsync(new URL(`models/${id}.glb`, document.baseURI).href).then(({ scene }) => {
        scene.traverse((o) => {
          const mesh = o as Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.computeVertexNormals();
          const old = mesh.material as MeshStandardMaterial;
          mesh.material = new MeshStandardMaterial({ map: old.map, roughness: 0.78, metalness: id === "GRO17102-0" ? 0.3 : 0 });
        });
        const box = new Box3().setFromObject(scene), size = box.getSize(new Vector3());
        const longest = Math.max(size.x, size.y, size.z);
        scene.position.sub(box.getCenter(new Vector3()));
        const holder = new Mesh();
        holder.add(scene);
        holder.scale.setScalar(2.45 / longest);
        return { object: holder, widthCm: longest * 100 };
      });
      hit.catch(() => this.cache.delete(id));
      this.cache.set(id, hit);
    }
    return hit;
  }

  private swap(next: Object3D | null) {
    if (this.current) {
      this.scene.remove(this.current);
      const mesh = this.current as Mesh;
      // Scans stay cached; generated stones are rebuilt when needed.
      if (mesh.geometry?.getAttribute("color")) { mesh.geometry.dispose(); (mesh.material as MeshStandardMaterial).dispose(); }
    }
    this.current = next;
    if (next) this.scene.add(next);
  }

  private draw() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.draw();
  }
}
