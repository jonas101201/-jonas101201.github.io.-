import * as T from "three";

import type { CompanionId } from "./companions";
import type { CompanionExpression } from "./Companion";
import type { Look } from "./cosmetics";

export type Pose =
  | "idle"
  | "greet"
  | "celebrate"
  | "joy"
  | "encourage"
  | "think"
  | "unlock"
  | "still";

type Parent = T.Object3D;
const { sin, cos, PI } = Math;
const tau = 2 * PI;
const tempo = {
  orbit: 2.1,
  ember: 3.3,
  spectre: 1.55,
  bloom: 1.91,
  glitch: 2.65,
  cosmo: 1.32,
  pflanziska: 1.73,
};

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
const templates = new Map<string, Promise<T.Group>>();
export function loadPortrait(id: CompanionId) {
  const file =
    id === "pflanziska" ? "Pflanziska" : id === "orbit" ? "Orbit" : "Ember";
  let task = templates.get(file);
  if (!task) {
    task = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(import.meta.env.BASE_URL + "worlds/models/" + file + ".glb")
      .then((g) => g.scene)
      .catch((error) => {
        templates.delete(file);
        throw error;
      });
    templates.set(file, task);
  }
  return task;
}
export function buildModel(
  template: T.Group,
  id: CompanionId,
  detail: boolean,
  stage = 0,
  look: Look = {},
  expression: CompanionExpression = "neutral",
) {
  const scene = new T.Scene();
  const frames: ((t: number, pulse: number, wave: number) => void)[] = [];
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
  function own<A extends T.BufferGeometry | T.Material | T.Texture>(x: A) {
    resources.add(x);
    return x;
  }
  const group = (parent: Parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const root = group(scene),
    body = group(root);
  const n = detail ? 48 : 24;
  const sphere = own(new T.SphereGeometry(1, n, n / 2));
  function mat(
    color: string,
    roughness = 0.43,
    metalness = 0.04,
    glow = 0,
    opacity = 1,
  ) {
    return own(
      new T.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        emissive: color,
        emissiveIntensity: glow,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      }),
    );
  }

  const gold = mat("#efab46", 0.23, 0.86),
    blue = mat("#5acedf", 0.19, 0.25, 1.3),
    pink = mat("#fc7897", 0.5, 0, 0.2);
  function mesh(
    p: Parent,
    geo: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const o = new T.Mesh(own(geo), m);
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function oval(
    p: Parent,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b = a,
    c = a,
  ) {
    const o = mesh(p, sphere, m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  }
  function loop(
    p: Parent,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
  ) {
    return mesh(
      p,
      new T.TorusGeometry(r, w, detail ? 12 : 7, n * 2),
      m,
      x,
      y,
      z,
    );
  }

  const sides = [-1, 1],
    cap = 0.85;
  function star(
    p: Parent,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    points = 5,
  ) {
    const shape = new T.Shape();
    for (let j = 0; j < points * 2; j++) {
      const a = (j * PI) / points,
        d = r * (j % 2 ? 0.51 : 1);
      if (j) shape.lineTo(sin(a) * d, cos(a) * d);
      else shape.moveTo(0, d);
    }
    shape.closePath();
    return mesh(
      p,
      new T.ExtrudeGeometry(shape, {
        depth: 0.012,
        bevelSegments: 3,
        bevelSize: 0.004,
        bevelThickness: 0.004,
      }),
      m,
      x,
      y,
      z,
    );
  }

  const model = template.clone();
  scene.add(model);
  const plant = id === "pflanziska";
  model.position.y = plant ? -1.72 : -1.17;
  if (plant) model.scale.setScalar(0.955);
  const actor = model.children.find((o) =>
    o.name.startsWith(
      plant ? "Pflanziska" : id === "orbit" ? "ORBIT" : "EMBER",
    ),
  )!;
  const fire = id === "ember";
  const dynamics: Array<(t: number, p: number, w: number) => void> = [];
  let index = 0;
  model.traverse((o) => {
    const name = o.name;
    const initial = o.rotation.clone(),
      base = o.position.clone(),
      size = o.scale.clone();
    if (name.startsWith("Shoulder")) {
      const side = Math.sign(base.x);
      dynamics.push((t, p, w) => {
        o.rotation.z =
          initial.z +
          side *
            (0.116 * sin(2.4 * t + side) +
              0.48 * p +
              (side > 0 ? w * (1.16 + 0.25 * sin(14 * t)) : 0));
      });
    }
    if (name.startsWith("Spring"))
      dynamics.push((t, p) => {
        o.rotation.z = initial.z + 0.085 * sin(t * 3) + 0.19 * p * sin(13 * t);
      });
    if (name.startsWith("Helmet"))
      dynamics.push((t, p, w) => {
        o.rotation.z = initial.z + 0.052 * sin(t * 2) + w * 0.11;
        o.rotation.x = initial.x + 0.043 * sin(t * 2.7) + p * 0.085;
      });
    if (name.startsWith("Drifting")) {
      const i = index++;
      dynamics.push((t) => {
        const u = ((t * ((i % 2) + 1)) / 4 + i * 0.618) % 1;
        o.position.y = 0.62 + 2.19 * u;
        o.position.x = base.x + 0.064 * sin(6 * u + i);
        o.scale.copy(size).multiplyScalar(Math.min(1, 5 * sin(PI * u)));
      });
    }
    if (name.startsWith("Cotton_tie")) {
      const path: number[] = o.userData.path;
      const i = Number(name.slice(-3)) || 0;
      dynamics.push((t, p, w) => {
        const u = (t % 6) * 5,
          k = Math.floor(u) * 3,
          a = u % 1;
        if (path)
          o.position.set(
            path[k]! * (1 - a) + path[k + 3]! * a,
            path[k + 1]! * (1 - a) + path[k + 4]! * a,
            path[k + 2]! * (1 - a) + path[k + 5]! * a,
          );
        const angle = (t * tau) / 6;
        o.rotation.z =
          -0.056 * sin(2 * angle + i) -
          0.031 * sin(3 * angle + i) +
          (p * 0.18 + w * 0.14) * sin(t * 8 + i);
      });
    }
    if (name.startsWith("Paper_charm")) {
      const i = Number(name.slice(-3)) || 0;
      dynamics.push((t) => {
        o.rotation.y = initial.y + 0.34 * (cos((t * tau) / 3 + i) - cos(i));
      });
    }
    if (plant ? name.startsWith("Eyelid") : name.startsWith("Eye"))
      dynamics.push((t, p) => {
        o.scale.y =
          size.y *
          (expression === "happy" || p > 0.64
            ? 0.28
            : 1 - 0.93 * Math.pow(Math.max(0, sin(t * 1.67)), 156));
      });
    if (!(o instanceof T.Mesh)) return;
    const weights = o.morphTargetInfluences;
    if (plant && weights) {
      // Three strips periods from Blender's numbered object names.
      const k = Number(o.parent?.name.slice(-3)) || 0;
      const j =
        k < 36
          ? k
          : k < 55
            ? k - 36
            : k < 69
              ? k - 55
              : k < 78
                ? k - 69
                : (k - 78) % 10;
      const angle =
        k < 69
          ? j * 2.399 + 0.73
          : k < 78
            ? [-0.62, -1.262, -0.776, 0.469, 0.866, 1.172, 1.373, 1.649, 0.57][
                j
              ]!
            : (j * tau) / 10;
      const phase = k >= 69 && k < 78 ? j * 2.7 : j * 3.48;
      dynamics.push((t) => {
        weights[0] =
          0.69 * sin((t * tau) / 6 + phase) + 0.27 * sin(t * PI + angle);
      });
    } else if (weights)
      dynamics.push((t) => {
        weights[0] = sin(t * PI);
        weights[1] = cos(t * 1.5 * PI);
      });
    const m = own(o.material.clone()) as T.MeshStandardMaterial;
    o.material = m;
    if (plant && m.name.startsWith("Yucca") && !m.name.includes("bark"))
      m.side = T.DoubleSide;
    if (m.name.match(/Apricot|Liquid amber|Hollow foil/)) {
      m.emissive.set(0x000000);
      m.roughness = 0.42;
      m.side = T.FrontSide;
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1.26,1.30,0.40);",
        );
      };
      m.transparent = !m.name.startsWith("Apricot");
      m.depthWrite = !m.transparent;
      m.opacity = m.transparent ? 0.62 : 1;
    }
    if (m.name.match(/Reactor|Ice phosphor|Ion trail|Corona|Hot edge/)) {
      const glow = m.emissiveIntensity;
      dynamics.push((t, p) => {
        m.emissiveIntensity = glow * (0.77 + 0.22 * sin(t * 3.1) + p * 0.5);
      });
    }
  });
  // Soft radial light without a full-frame bloom pass.
  const pixels = document.createElement("canvas");
  pixels.width = pixels.height = 128;
  const ctx = pixels.getContext("2d")!;
  const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  falloff.addColorStop(0, "#fff");
  falloff.addColorStop(0.36, "#ffffff68");
  falloff.addColorStop(1, "#ffffff00");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 128, 128);
  const texture = own(new T.CanvasTexture(pixels));
  const shadow = mesh(
    scene,
    new T.PlaneGeometry(2.5, 1.85),
    own(
      new T.MeshBasicMaterial({
        map: texture,
        color: 0x160909,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      }),
    ),
    0,
    -1.136,
    0,
  );
  shadow.rotation.x = -PI / 2;
  if (plant) {
    shadow.position.y = -1.715;
    shadow.scale.setScalar(0.72);
  } else
    for (const side of sides) {
      const glow = own(
        new T.SpriteMaterial({
          map: texture,
          color: fire ? 0xff6506 : 0x41bfff,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      const sprite = new T.Sprite(glow);
      sprite.position.set(
        fire ? side * 0.46 : 0.38 + side * 0.26,
        fire ? 0.51 : 1.75,
        fire ? 0.66 : 1.074,
      );
      sprite.scale.setScalar(fire ? 1.27 : 0.54);
      actor.add(sprite);
      dynamics.push((t, p) => {
        glow.opacity = 0.32 + 0.07 * sin(3 * t) + p * 0.17;
      });
    }
  const lamp = new T.PointLight(0xff660f, 2, 3);
  if (fire) {
    lamp.position.set(0.13, -0.69, 0.55);
    scene.add(lamp);
  }
  if (look.eyes)
    for (const side of sides)
      loop(
        body,
        blue,
        plant
          ? -0.16 + side * 0.082
          : fire
            ? -0.08 + side * 0.23
            : 0.38 + side * 0.254,
        plant ? -0.19 : fire ? -0.11 : 0.56,
        plant ? 0.22 : 0.99,
        plant ? 0.059 : 0.128,
        0.012,
      );
  if (stage > 0 || look.rings) {
    const orbit = loop(body, blue, 0, 0.4, 0, 0.89, 0.009);
    orbit.rotation.x = 1.36;
    frames.push((t) => {
      orbit.rotation.z = t;
      orbit.rotation.y = 0.23 * sin(t);
    });
  }
  if (look.crown) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.132,
        y = cap - 0.071 * Math.abs(i);
      if (look.crown === "garden-flower-crown") {
        for (let k = 0; k < 5; k++)
          oval(
            body,
            pink,
            x + 0.049 * sin((k * tau) / 5),
            y + 0.049 * cos((k * tau) / 5),
            0.44,
            0.038,
          );
        oval(body, gold, x, y, 0.482, 0.033);
      } else star(body, gold, x, y, 0.449, 0.087);
    }
  }
  if (look.crystals || stage >= 2)
    for (const s of sides) {
      const shard = mesh(
        body,
        new T.OctahedronGeometry(0.098),
        blue,
        s * 0.849,
        -0.434,
        0,
      );
      shard.scale.y = 1.64;
      frames.push((t) => {
        shard.rotation.y = t;
        shard.position.y = -0.43 + 0.06 * sin(t * 2 + s);
      });
    }
  if (stage >= 3)
    for (const s of sides) star(body, gold, s * 0.71, 0.61, 0.12, 0.1);
  if (look.particles) {
    const luminous = mat(
      id === "ember" ? "#ff9b06" : id === "spectre" ? "#bc86ff" : "#8accff",
      0.25,
      0,
      1.5,
    );
    for (let k = 0; k < (detail ? 16 : 8); k++) {
      const spark = mesh(body, new T.OctahedronGeometry(0.028), luminous);
      frames.push((t) => {
        const f = (t * (0.18 + 0.04 * (k % 5)) + k * 0.618) % 1;
        spark.position.set(
          (k % 2 ? 1 : -1) * (0.69 + 0.26 * sin(k * 7 + f * 3)),
          1.9 * f - 0.9,
          0.2 * cos(k),
        );
        spark.scale.set(1, 1.83, 1).multiplyScalar(sin(PI * f));
        spark.rotation.z = sin(k + t) * 0.56;
      });
    }
  }

  scene.add(new T.HemisphereLight(0xfffaff, 0x806579, 0.5));
  for (const [x, y, z, c, power] of [
    [-3, 5, 4, 0xffeee0, 1.72],
    [2, 2, -3, 0xffad59, 3.8],
    [-3, 1, -2, 0x91ceff, 2.1],
  ] as const) {
    const sun = new T.DirectionalLight(c, fire ? power * 0.52 : power);
    sun.position.set(x, y, z);
    scene.add(sun);
  }
  const initial = actor.rotation.clone();
  function animate(t: number, pose: Pose, elapsed: number) {
    const u = Math.min(
      1,
      elapsed / (pose === "unlock" ? 2 : pose === "celebrate" ? 1.18 : 0.93),
    );
    const beat = ["idle", "still", "think"].includes(pose)
      ? 0
      : sin(PI * u) ** 2;
    const p = pose === "encourage" ? 0 : beat,
      w = pose === "greet" ? beat : 0;
    const phase = t * tempo[id];
    actor.position.y = plant
      ? 0.061 * p
      : 0.025 * sin(phase) + p * (pose === "joy" ? 0.16 : 0.085);
    actor.rotation.y =
      initial.y +
      0.082 * sin(phase * 0.64) +
      (pose === "unlock" ? tau * u * u * (3 - 2 * u) : 0);
    actor.rotation.z =
      initial.z +
      0.026 * sin(phase) +
      (pose === "think" || expression === "thoughtful"
        ? 0.1
        : pose === "encourage"
          ? -0.116 * beat
          : pose === "celebrate"
            ? p * 0.13 * sin(4 * PI * u)
            : w * 0.065);
    if (plant) actor.rotation.z *= 0.55;
    root.position.y = actor.position.y;
    lamp.intensity = 2 + 0.37 * sin(phase * 2) + p;
    dynamics.forEach((fn) => fn(t, p, w));
    frames.forEach((fn) => fn(t, p, w));
  }
  return {
    scene,
    animate,
    dispose: () => resources.forEach((o) => o.dispose()),
  };
}
