/**
 * The drawing style: flat colour with one step of shade, and an ink outline that wobbles like a brush.
 * The outline is a second, slightly larger copy of each shape that only shows its back.
 */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = {
  ink: '#1b1512',
  night: '#1d2b44',
  nightSoft: '#2c3f60',
  lamp: '#ffd98a',
  amber: '#f2ab2e',
  crust: '#e9a23b',
  crustDark: '#c67a26',
  cream: '#fff1d2',
  white: '#ffffff',
  lady: '#de3b26',
  leaf: '#1d6a43',
  leafDark: '#15512f',
  mint: '#bfe0cb',
  peach: '#f6c9ae',
  lid: '#f3c9b4',
  wood: '#c98a4b',
  woodDark: '#a96d35',
  pink: '#f3a7b5',
  choc: '#6b3f22',
  stone: '#8b93a3',
  stoneDark: '#6d7688',
} as const;

const place = /* glsl */ `
  vec4 p = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
    n = mat3(instanceMatrix) * n;
  #endif
`;

const paint = new THREE.ShaderMaterial({
  vertexColors: true,
  vertexShader: /* glsl */ `
    varying vec3 vColor;
    varying float vLight;
    void main() {
      ${place}
      vColor = color;
      vLight = dot(normalize(mat3(modelMatrix) * n), normalize(vec3(-0.45, 0.8, 0.65)));
      gl_Position = projectionMatrix * modelViewMatrix * p;
    }`,
  fragmentShader: /* glsl */ `
    varying vec3 vColor;
    varying float vLight;
    void main() {
      float lit = smoothstep(-0.06, -0.02, vLight);
      gl_FragColor = vec4(vColor * mix(vec3(0.66, 0.62, 0.7), vec3(1.0), lit), 1.0);
      #include <colorspace_fragment>
    }`,
});

const outline = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { ink: { value: new THREE.Color(C.ink) } },
  vertexShader: /* glsl */ `
    void main() {
      ${place}
      vec4 v = modelViewMatrix * p;
      float brush = 1.0 + 0.3 * sin(position.x * 9.0 + position.y * 7.0) + 0.22 * sin(position.y * 17.0 - position.z * 13.0 + position.x * 5.0);
      float far = clamp(-v.z / 13.0, 0.6, 1.5);
      v.xyz += mat3(modelViewMatrix) * n * brush * far;
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 ink;
    void main() {
      gl_FragColor = vec4(ink, 1.0);
      #include <colorspace_fragment>
    }`,
});

type V3 = [number, number, number];
type Put = { at?: V3; turn?: V3; size?: V3 | number; /** Outline width in world units. 0 draws none. */ line?: number };

function matrix({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Put) {
  const s: V3 = typeof size === 'number' ? [size, size, size] : size;
  return new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...s));
}

export type Shape = { fill: THREE.BufferGeometry; hull: THREE.BufferGeometry | null };

/** Collects shapes and turns them into one coloured mesh and one outline mesh. */
export class Ink {
  private fills: THREE.BufferGeometry[] = [];
  private hulls: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, color: string, put: Put = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.applyMatrix4(matrix(put));
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.fills.push(g);

    const line = put.line ?? 0.03;
    if (line) {
      const only = new THREE.BufferGeometry();
      only.setAttribute('position', g.attributes.position.clone());
      // Shared corners make the outline close around the shape.
      const hull = mergeVertices(only, 1e-3);
      hull.computeVertexNormals();
      this.widen(hull, line);
    }
    return this;
  }

  /** A box whose edges are cut into short pieces, so the outline can wobble. */
  box(w: number, h: number, d: number, color: string, put: Put = {}) {
    const cuts = (v: number) => Math.max(1, Math.min(28, Math.round(v / 0.45)));
    const g = new THREE.BoxGeometry(w, h, d, cuts(w), cuts(h), cuts(d));
    this.add(g, color, { ...put, line: 0 });
    const line = put.line ?? 0.035;
    if (line) {
      const only = new THREE.BufferGeometry();
      only.setAttribute('position', g.toNonIndexed().attributes.position);
      const hull = mergeVertices(only, 1e-3);
      const p = hull.attributes.position;
      const normal = new Float32Array(p.count * 3);
      const side = (v: number, half: number) => (Math.abs(Math.abs(v) - half) < 1e-3 ? Math.sign(v) : 0);
      for (let i = 0; i < p.count; i++) normal.set([side(p.getX(i), w / 2), side(p.getY(i), h / 2), side(p.getZ(i), d / 2)], i * 3);
      hull.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      const m = matrix(put);
      p.applyMatrix4(m);
      hull.attributes.normal.applyNormalMatrix(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().extractRotation(m)));
      // applyNormalMatrix makes every normal one unit long; corners need to reach further.
      const n = hull.attributes.normal;
      for (let i = 0; i < n.count; i++) {
        const k = Math.hypot(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2]) * line;
        n.setXYZ(i, n.getX(i) * k, n.getY(i) * k, n.getZ(i) * k);
      }
      this.hulls.push(hull);
    }
    return this;
  }

  private widen(hull: THREE.BufferGeometry, line: number) {
    const n = hull.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * line, n.getY(i) * line, n.getZ(i) * line);
    this.hulls.push(hull);
  }

  shape(): Shape {
    return { fill: mergeGeometries(this.fills), hull: this.hulls.length ? mergeGeometries(this.hulls) : null };
  }

  build(): THREE.Group {
    return draw(this.shape());
  }
}

export function draw({ fill, hull }: Shape) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(fill, paint));
  if (hull) group.add(new THREE.Mesh(hull, outline));
  return group;
}

/** Many copies of one shape in two draw calls. */
export function drawMany({ fill, hull }: Shape, spots: THREE.Matrix4[]) {
  const group = new THREE.Group();
  for (const [geometry, material] of [[fill, paint], [hull, outline]] as const) {
    if (!geometry) continue;
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    spots.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}

export const ball = (detail = 24) => new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7));
export const stick = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 5, 10);

/** A bent tube through the points, for arms and antennae. */
export function wire(points: V3[], radius: number) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), points.length * 6, radius, 8);
}

/** Something drawn on a canvas and put in the world as a flat piece. */
export function sheet(w: number, h: number, paintOn: (c: CanvasRenderingContext2D, w: number, h: number) => void, scale = 160) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  paintOn(c, w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.02 }));
}
