import { BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3, type PerspectiveCamera } from "three";
import { GROUP_COLOR, GROUP_OF, type Group, type Site } from "../data";
import { toVector } from "../geo";

export interface Filter { hidden: Set<Group>; witnessedOnly: boolean }

const vertex = /* glsl */ `
  attribute vec3 aColor; attribute float aSize; attribute float aFell; attribute float aShow; attribute float aBorn;
  uniform float uScale, uZoom, uTime;
  varying vec3 vColor; varying float vFell; varying float vAlpha; varying float vFlash;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float facing = dot(normalize(world.xyz), normalize(cameraPosition - world.xyz));
    vAlpha = smoothstep(0.02, 0.22, facing) * aShow;
    vColor = aColor; vFell = aFell;
    vFlash = exp(-max(uTime - aBorn, 0.0) * 2.6);
    gl_Position = vAlpha <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * world;
    gl_PointSize = aSize * uScale * uZoom * mix(1.0, 2.6, aFell) * (1.0 + vFlash * 4.0);
  }`;

// Seen falling: a bright core with a halo. Found later: a small open ring, no light of its own.
const fragment = /* glsl */ `
  uniform float uDim;
  varying vec3 vColor; varying float vFell; varying float vAlpha; varying float vFlash;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float a; vec3 c = vColor;
    if (vFell > 0.5) {
      float core = smoothstep(0.42, 0.26, r);
      a = core * 0.9 + 0.34 * pow(1.0 - r, 2.2);
      c = mix(vColor, vec3(1.0, 0.97, 0.90), smoothstep(0.20, 0.0, r) * 0.55 + vFlash * 0.4);
      a += vFlash * 0.7 * pow(1.0 - r, 1.6);
    } else {
      a = smoothstep(1.0, 0.8, r) * mix(0.22, 0.72, smoothstep(0.42, 0.72, r));
    }
    gl_FragColor = vec4(c, clamp(a, 0.0, 1.0) * vAlpha * uDim);
    #include <colorspace_fragment>
  }`;

export class Markers {
  readonly objects: Points[];
  private readonly positions: Float32Array;
  private readonly show: Float32Array;
  private readonly sizes: Float32Array;
  private readonly uniforms = { uScale: { value: 1 }, uZoom: { value: 1 }, uDim: { value: 1 }, uTime: { value: 0 } };
  private readonly attributes: BufferAttribute[] = [];
  private readonly born: BufferAttribute[] = [];
  private rule: Filter = { hidden: new Set(), witnessedOnly: false };
  private year: number | null = null;

  constructor(private readonly sites: Site[]) {
    const n = sites.length;
    this.positions = new Float32Array(n * 3);
    this.show = new Float32Array(n).fill(1);
    this.sizes = new Float32Array(n);
    const colors = new Float32Array(n * 3);
    const v = new Vector3(), c = new Color();
    sites.forEach((s, i) => {
      toVector(s.lat, s.lon, 1.0015, v).toArray(this.positions, i * 3);
      c.set(GROUP_COLOR[GROUP_OF[s.lead.kind]]).toArray(colors, i * 3);
      this.sizes[i] = 2.6 + Math.min(5.5, Math.log10((s.lead.mass ?? 1) + 1) * 0.78) + Math.log10(s.members.length) * 1.3;
    });
    // Two draws: finds first, witnessed falls on top.
    const order = sites.map((_, i) => i);
    const make = (fell: boolean) => {
      const pick = order.filter((i) => sites[i].lead.fell === fell);
      const take = (src: Float32Array, k: number) => {
        const out = new Float32Array(pick.length * k);
        pick.forEach((i, j) => out.set(src.subarray(i * k, i * k + k), j * k));
        return new BufferAttribute(out, k);
      };
      const show = new BufferAttribute(new Float32Array(pick.length).fill(1), 1);
      show.name = fell ? "fell" : "found";
      const geometry = new BufferGeometry()
        .setAttribute("position", take(this.positions, 3))
        .setAttribute("aColor", take(colors, 3))
        .setAttribute("aSize", take(this.sizes, 1))
        .setAttribute("aFell", new BufferAttribute(new Float32Array(pick.length).fill(Number(fell)), 1))
        .setAttribute("aShow", show);
      const born = new BufferAttribute(new Float32Array(pick.length).fill(-1e3), 1);
      geometry.setAttribute("aBorn", born);
      this.born.push(born);
      this.attributes.push(show);
      this.picks.push(pick);
      const points = new Points(geometry, new ShaderMaterial({
        vertexShader: vertex, fragmentShader: fragment, uniforms: this.uniforms,
        // The shader hides the far side itself. A depth test would cut dots in half where the globe curves away.
        transparent: true, depthWrite: false, depthTest: false, blending: NormalBlending,
      }));
      points.frustumCulled = false;
      points.renderOrder = fell ? 3 : 2;
      return points;
    };
    this.objects = [make(false), make(true)];
  }
  private readonly picks: number[][] = [];

  filter(rule: Filter) { this.rule = rule; this.apply(false); }

  /** Shows only falls seen up to a year; null shows everything. With `flash`, new arrivals light up. */
  setYear(year: number | null, flash: boolean) { this.year = year; this.apply(flash); }

  private apply(flash: boolean) {
    const { hidden, witnessedOnly } = this.rule, year = this.year;
    const before = flash ? this.show.slice() : null;
    this.sites.forEach((s, i) => {
      // A site stays while any of its stones passes the filter.
      this.show[i] = Number(s.members.some((m) => !hidden.has(GROUP_OF[m.kind]) && (year === null ? !witnessedOnly || m.fell : m.fell && m.year! <= year)));
    });
    this.attributes.forEach((a, k) => {
      const born = this.born[k];
      this.picks[k].forEach((i, j) => {
        (a.array as Float32Array)[j] = this.show[i];
        if (!before) (born.array as Float32Array)[j] = -1e3;
        else if (!before[i] && this.show[i]) (born.array as Float32Array)[j] = this.uniforms.uTime.value;
      });
      a.needsUpdate = born.needsUpdate = true;
    });
  }

  update(distance: number, pixelRatio: number, dim: number, seconds: number) {
    this.uniforms.uTime.value = seconds;
    this.uniforms.uScale.value = pixelRatio;
    this.uniforms.uZoom.value = Math.min(2.1, Math.max(0.8, 1.55 / Math.max(0.35, distance - 1) ** 0.55));
    this.uniforms.uDim.value = dim;
  }

  /** Site under the pointer. Witnessed falls win over finds when both are in reach. */
  pick(x: number, y: number, width: number, height: number, camera: PerspectiveCamera, reach: number): Site | null {
    const v = new Vector3(), p = new Vector3(), eye = camera.position;
    let best: Site | null = null, bestScore = Infinity;
    for (let i = 0; i < this.sites.length; i++) {
      if (!this.show[i]) continue;
      p.fromArray(this.positions, i * 3);
      if (p.dot(eye) <= 1.03) continue;
      v.copy(p).project(camera);
      const dx = ((v.x + 1) / 2) * width - x, dy = ((1 - v.y) / 2) * height - y;
      const d = Math.hypot(dx, dy);
      if (d > reach) continue;
      const score = d - (this.sites[i].lead.fell ? reach * 0.45 : 0) - this.sizes[i] * 0.4;
      if (score < bestScore) { bestScore = score; best = this.sites[i]; }
    }
    return best;
  }
}
