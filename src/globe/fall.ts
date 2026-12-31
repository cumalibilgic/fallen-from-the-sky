import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Group, Points, ShaderMaterial, Vector3,
  type PerspectiveCamera,
} from "three";
import { bearingVector } from "../geo";
import type { Glow } from "./earth";

export interface FallOptions {
  site: Vector3;
  /** Compass bearing the meteorite comes from. */
  from: number;
  pieces: number;
  /** Grams; heavier falls burn brighter. */
  mass: number | null;
  seconds: number;
  seed: number;
}

const COUNT = 2600;
const random = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) | 0;
  return (seed >>> 0) / 4294967296;
};
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** Share of the timeline spent in flight before the main flash, and until the ground is reached. */
const BURST = 0.52, GROUND = 0.7;

const vertex = /* glsl */ `
  attribute float aBirth, aLife, aSize, aHeat; attribute vec3 aDrift;
  uniform float uTime, uScale;
  varying float vAge, vHeat;
  void main() {
    float age = (uTime - aBirth) / aLife;
    vAge = age; vHeat = aHeat;
    vec3 p = position + aDrift * max(age, 0.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    bool alive = age >= 0.0 && age < 1.0;
    gl_Position = alive ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = alive ? min(aSize * mix(1.0, 2.4, age) * uScale / -mv.z, 220.0) : 0.0;
  }`;

const fragment = /* glsl */ `
  varying float vAge, vHeat;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float cool = clamp(vAge * 1.5 + (1.0 - vHeat) * 0.45, 0.0, 1.0);
    vec3 c = mix(vec3(1.0, 0.96, 0.86), vec3(1.0, 0.58, 0.20), smoothstep(0.0, 0.32, cool));
    c = mix(c, vec3(0.62, 0.16, 0.07), smoothstep(0.32, 0.7, cool));
    c = mix(c, vec3(0.16, 0.15, 0.13), smoothstep(0.7, 1.0, cool));
    float a = pow(1.0 - r, 2.0) * pow(1.0 - vAge, 1.8) * mix(0.14, 0.46, vHeat);
    gl_FragColor = vec4(c * a, a);
    #include <colorspace_fragment>
  }`;

/** The path is stylised: real entries are far longer and flatter than would fit on a globe. */
export class Fall {
  readonly object = new Group();
  private readonly material: ShaderMaterial;
  private readonly head: Points;
  private readonly headMaterial: ShaderMaterial;
  private readonly dir: Vector3;
  private readonly start: Vector3;
  private readonly burst: Vector3;
  private readonly power: number;
  private readonly targets: Vector3[] = [];
  private time = 0;

  constructor(private readonly o: FallOptions, private readonly glow: Glow) {
    const up = o.site.clone().normalize();
    this.dir = bearingVector(up, o.from);
    this.start = up.clone().multiplyScalar(1.29).addScaledVector(this.dir, 0.74);
    this.burst = up.clone().multiplyScalar(1.07).addScaledVector(this.dir, 0.055);
    this.power = 0.75 + Math.min(0.75, Math.log10((o.mass ?? 100) + 1) / 9);
    const rnd = random(o.seed || 1);
    const side = up.clone().cross(this.dir);
    for (let i = 0; i < o.pieces; i++) {
      const spread = i === 0 ? 0 : 0.032;
      this.targets.push(up.clone().addScaledVector(this.dir, (rnd() - 0.65) * spread * 2.4)
        .addScaledVector(side, (rnd() - 0.5) * spread).normalize());
    }

    const pos = new Float32Array(COUNT * 3), drift = new Float32Array(COUNT * 3);
    const birth = new Float32Array(COUNT), life = new Float32Array(COUNT), size = new Float32Array(COUNT), heat = new Float32Array(COUNT);
    const p = new Vector3(), jitter = new Vector3();
    for (let i = 0; i < COUNT; i++) {
      const u = i / COUNT;
      jitter.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5);
      if (u < 0.66) {
        // Main trail, denser towards the flash.
        const t = Math.pow(rnd(), 0.7) * BURST;
        this.at(t, 0, p);
        birth[i] = t; life[i] = 0.22 + rnd() * 0.42;
        size[i] = (0.007 + 0.020 * (t / BURST) ** 2 * (0.25 + rnd())) * this.power;
        heat[i] = 0.55 + rnd() * 0.45;
        p.addScaledVector(jitter, 0.004 + 0.008 * (t / BURST));
        jitter.multiplyScalar(0.03).addScaledVector(up, 0.006).toArray(drift, i * 3);
      } else if (u < 0.78) {
        // Sparks thrown out by the flash.
        p.copy(this.burst);
        birth[i] = BURST + rnd() * 0.01; life[i] = 0.1 + rnd() * 0.24;
        size[i] = 0.006 + rnd() * 0.016; heat[i] = 1;
        jitter.normalize().multiplyScalar((0.02 + rnd() * 0.07) * this.power).addScaledVector(this.dir, -0.05).toArray(drift, i * 3);
      } else {
        // Thin trails of the pieces on their way down.
        const t = BURST + rnd() * (GROUND - BURST);
        this.at(t, i % o.pieces, p);
        birth[i] = t; life[i] = 0.08 + rnd() * 0.2;
        size[i] = 0.006 + rnd() * 0.008; heat[i] = 0.2 + rnd() * 0.4;
        jitter.multiplyScalar(0.01).toArray(drift, i * 3);
      }
      p.toArray(pos, i * 3);
    }
    const g = new BufferGeometry()
      .setAttribute("position", new BufferAttribute(pos, 3)).setAttribute("aDrift", new BufferAttribute(drift, 3))
      .setAttribute("aBirth", new BufferAttribute(birth, 1)).setAttribute("aLife", new BufferAttribute(life, 1))
      .setAttribute("aSize", new BufferAttribute(size, 1)).setAttribute("aHeat", new BufferAttribute(heat, 1));
    this.material = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
    });
    const trail = new Points(g, this.material);

    this.headMaterial = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aGlow; uniform float uScale; varying float vGlow;
        void main() { vGlow = aGlow; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aGlow * uScale / -mv.z, 900.0); }`,
      fragmentShader: /* glsl */ `
        varying float vGlow;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vGlow <= 0.0) discard;
          float a = pow(1.0 - r, 3.2) * 0.85 + smoothstep(0.16, 0.05, r);
          gl_FragColor = vec4(mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.98, 0.93), smoothstep(0.42, 0.04, r)) * a, a);
          #include <colorspace_fragment>
        }`,
    });
    const n = o.pieces + 1;
    this.head = new Points(new BufferGeometry()
      .setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3))
      .setAttribute("aGlow", new BufferAttribute(new Float32Array(n), 1)), this.headMaterial);
    for (const points of [trail, this.head]) { points.frustumCulled = false; points.renderOrder = 6; this.object.add(points); }
    glow.uSite.value.copy(up);
  }

  /** Position of a piece on the timeline: one body before the burst, separate ones after it. */
  private at(t: number, piece: number, out: Vector3): Vector3 {
    if (t <= BURST) return out.lerpVectors(this.start, this.burst, Math.pow(t / BURST, 1.25));
    const k = clamp((t - BURST) / (GROUND - BURST));
    // Air has taken the speed away: the last part falls more steeply.
    out.lerpVectors(this.burst, this.targets[piece], ease(k) * 0.35 + k * 0.65);
    return out.addScaledVector(this.o.site, 0.014 * Math.sin(k * Math.PI));
  }

  /** Advances the animation; returns false when it is over. */
  update(dt: number, scale: number): boolean {
    this.time += dt / this.o.seconds;
    const t = this.time;
    this.material.uniforms.uTime.value = t;
    this.material.uniforms.uScale.value = this.headMaterial.uniforms.uScale.value = scale;

    const pos = this.head.geometry.getAttribute("position") as BufferAttribute;
    const size = this.head.geometry.getAttribute("aGlow") as BufferAttribute;
    const p = new Vector3();
    const flash = t < BURST ? 0 : Math.exp(-(t - BURST) * 15) * clamp((t - BURST) / 0.008);
    for (let i = 0; i < this.o.pieces; i++) {
      this.at(clamp(t), i, p);
      pos.setXYZ(i, p.x, p.y, p.z);
      const flight = t < BURST ? (i === 0 ? 0.03 + 0.11 * (t / BURST) ** 2 : 0) : t < GROUND ? 0.03 * (1 - ((t - BURST) / (GROUND - BURST)) * 0.6) : 0;
      size.setX(i, flight * this.power);
    }
    pos.setXYZ(this.o.pieces, this.burst.x, this.burst.y, this.burst.z);
    size.setX(this.o.pieces, flash * 0.95 * this.power);
    pos.needsUpdate = size.needsUpdate = true;

    this.at(clamp(t), 0, this.glow.uFire.value);
    if (flash > 0.02) this.glow.uFire.value.copy(this.burst);
    this.glow.uFireLight.value = (t < BURST ? 1.4 * (t / BURST) ** 3 : flash * 9 + (t < GROUND ? 0.35 : 0)) * this.power;
    const ring = clamp((t - BURST) / (1 - BURST));
    this.glow.uRing.value = Math.pow(ring, 0.75) * 0.3 * this.power;
    this.glow.uRingLight.value = ring > 0 ? Math.pow(1 - ring, 1.8) * 0.75 : 0;
    return t < 1;
  }

  /** 0 before the flash, then a short decaying kick. */
  get shake() { return this.time < BURST ? 0 : Math.exp(-(this.time - BURST) * 14) * this.power; }

  /** A side-on place to watch from, with the site low in the frame. */
  watchFrom(camera: PerspectiveCamera): { position: Vector3; target: Vector3 } {
    const up = this.o.site.clone().normalize();
    let side = up.clone().cross(this.dir).normalize();
    if (side.dot(camera.position) < 0) side = side.negate();
    const wide = camera.aspect < 0.8 ? 1.5 : 1;
    return {
      position: up.clone().multiplyScalar(1.36 + 0.24 * wide).addScaledVector(side, 0.86 * wide).addScaledVector(this.dir, 0.16),
      target: up.clone().multiplyScalar(1.06).addScaledVector(this.dir, 0.17),
    };
  }

  dispose() {
    this.glow.uFireLight.value = this.glow.uRingLight.value = 0;
    for (const c of this.object.children as Points[]) { c.geometry.dispose(); (c.material as ShaderMaterial).dispose(); }
    this.object.removeFromParent();
  }
}
