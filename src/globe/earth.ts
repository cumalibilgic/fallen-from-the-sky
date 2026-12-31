import {
  AdditiveBlending, BackSide, BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial,
  LineSegments, Mesh, ShaderMaterial, SphereGeometry, Texture, TextureLoader, Vector3,
} from "three";
import { toVector } from "../geo";

export interface Outlines { coast: number[][]; borders: number[][] }

/** Live inputs for the light a falling meteorite throws on the ground. */
export interface Glow {
  uSite: { value: Vector3 };
  uFire: { value: Vector3 };
  uFireLight: { value: number };
  uRing: { value: number };
  uRingLight: { value: number };
}

const vertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vView;
  void main() {
    vPos = position;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;

const fragment = /* glsl */ `
  uniform sampler2D uRelief;
  uniform vec3 uKey, uSite, uFire;
  uniform float uFireLight, uRing, uRingLight, uReady;
  varying vec3 vPos;
  varying vec3 vView;
  const float PI = 3.14159265;

  void main() {
    vec3 n = normalize(vPos);
    // Texture lookup per pixel, with derivatives taken off the seam so no line shows at 180 degrees.
    vec2 uv = vec2(atan(n.x, n.z) / (2.0 * PI) + 0.5, asin(clamp(n.y, -1.0, 1.0)) / PI + 0.5);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + 0.5); dy.x -= floor(dy.x + 0.5);
    float g = textureGrad(uRelief, uv, dx, dy).r * uReady;
    float land = smoothstep(0.06, 0.15, g);
    float relief = clamp((g - 0.157) / 0.843, 0.0, 1.0);

    float key = dot(n, uKey) * 0.5 + 0.5;
    float facing = clamp(dot(n, normalize(cameraPosition - vPos)), 0.0, 1.0);
    vec3 sea = mix(vec3(0.0030, 0.0046, 0.0044), vec3(0.0090, 0.0150, 0.0145), key);
    vec3 ground = mix(vec3(0.004, 0.005, 0.004), vec3(0.125, 0.134, 0.098), pow(relief, 2.6)) * mix(0.30, 1.15, key);
    vec3 color = mix(sea, ground, land);
    color += vec3(0.050, 0.066, 0.040) * pow(1.0 - facing, 4.5) * key * key;

    // Fireball light: falls off with distance, and relief catches it.
    vec3 toFire = uFire - vPos;
    float lit = max(dot(n, normalize(toFire)), 0.0) / (1.0 + 90.0 * dot(toFire, toFire));
    color += vec3(1.0, 0.66, 0.36) * lit * uFireLight * mix(0.25, 0.35 + relief, land);

    // Shock front running outwards over the surface.
    float d = acos(clamp(dot(n, uSite), -1.0, 1.0));
    float front = exp(-pow((d - uRing) / 0.0045, 2.0)) + 0.35 * exp(-pow((d - uRing * 0.72) / 0.006, 2.0));
    color += vec3(1.0, 0.86, 0.66) * front * uRingLight;

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`;

function lines(paths: number[][], radius: number, color: string, opacity: number) {
  const out: number[] = [];
  const a = new Vector3(), b = new Vector3();
  for (const p of paths)
    for (let i = 2; i < p.length; i += 2) {
      toVector(p[i - 1], p[i - 2], radius, a);
      toVector(p[i + 1], p[i], radius, b);
      out.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  const geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(out, 3));
  return new LineSegments(geometry, new LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
}

export class Earth {
  readonly object = new Group();
  readonly glow: Glow = {
    uSite: { value: new Vector3(0, 1, 0) },
    uFire: { value: new Vector3(0, 2, 0) },
    uFireLight: { value: 0 },
    uRing: { value: 0 },
    uRingLight: { value: 0 },
  };
  private readonly surface: ShaderMaterial;
  private readonly loader = new TextureLoader();

  constructor() {
    this.surface = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment,
      uniforms: { ...this.glow, uRelief: { value: new Texture() }, uReady: { value: 0 }, uKey: { value: new Vector3(0, 0, 1) } },
    });
    const halo = new ShaderMaterial({
      side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
      uniforms: { uColor: { value: new Color("#8fae7a") } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vP;
        void main() { vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = normalize(p.xyz); gl_Position = projectionMatrix * p; }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying vec3 vN; varying vec3 vP;
        void main() { float a = pow(clamp(dot(vN, vP) * 2.4, 0.0, 1.0), 3.0) * 0.30; gl_FragColor = vec4(uColor * a, a); }`,
    });
    this.object.add(new Mesh(new SphereGeometry(1, 160, 100), this.surface));
    this.object.add(new Mesh(new SphereGeometry(1.06, 96, 64), halo));
  }

  /** Loads a relief map; a sharper one can replace it later. */
  async loadRelief(url: string, anisotropy: number) {
    const texture = await this.loader.loadAsync(url);
    texture.anisotropy = anisotropy;
    const old = this.surface.uniforms.uRelief.value as Texture;
    this.surface.uniforms.uRelief.value = texture;
    this.surface.uniforms.uReady.value = 1;
    old.dispose();
  }

  addOutlines({ coast, borders }: Outlines) {
    this.object.add(lines(coast, 1.0006, "#c9d2b4", 0.34));
    this.object.add(lines(borders, 1.0005, "#c9d2b4", 0.13));
  }

  /** The key light stays at the viewer's upper left, so the globe is always readable. */
  setKey(direction: Vector3) { this.surface.uniforms.uKey.value.copy(direction); }
}
