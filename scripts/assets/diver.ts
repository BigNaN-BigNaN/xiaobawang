import { fitEnvelope } from "./envelope";
import type { Kit } from "./geometry";
import * as T from "three";

// Cross-sections from sole to crown: y, sagittal center, sagittal and lateral radii, lateral offset.
export function sculpt(k: Kit) {
  return (
    node: Kit["root"],
    m: Kit["steel"],
    rows: number[][],
    segments = 8,
  ) => {
    const p = [],
      uv = [],
      indices = [];
    for (const [i, [y, x, a, b, z = 0]] of rows.entries()) {
      for (let j = 0; j <= segments; j++) {
        const t = (j * 2 * Math.PI) / segments;
        p.push(x + a * Math.sin(t), y, z + b * Math.cos(t));
        uv.push(j / segments, i / (rows.length - 1));
        const n = i * (segments + 1) + j;
        if (i && j)
          indices.push(
            n - segments - 2,
            n - segments - 1,
            n,
            n - segments - 2,
            n,
            n - 1,
          );
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const normals = g.attributes.normal;
    for (let i = 0; i < p.length / 3; i += segments + 1) {
      const v = new T.Vector3()
        .fromBufferAttribute(normals, i)
        .add(new T.Vector3().fromBufferAttribute(normals, i + segments))
        .normalize();
      for (const j of [i, i + segments]) normals.setXYZ(j, v.x, v.y, v.z);
    }
    k.part(node, m, g, 0, 0, 0);
  };
}

export function blacken(k: Kit) {
  for (const [m, color] of [
    [k.dark, 0x161925],
    [k.steel, 0x8596ac],
    [k.brass, 0x484250],
    [k.armor, 0x282b39],
    [k.cloth, 0x1d1e29],
    [k.light, 0xff1028],
    [k.hot, 0xff3446],
  ] as const) {
    const c = new T.Color(color);
    m.setBaseColorFactor([c.r, c.g, c.b, 1]);
    if (m === k.light || m === k.hot) m.setEmissiveFactor([c.r, c.g, c.b]);
  }
}

export function diver(k: Kit) {
  blacken(k);
  const {
    root,
    joint,
    part,
    mat,
    shell,
    dark,
    armor,
    steel,
    brass,
    light,
    hot,
  } = k;
  const skin = mat("abyss", 0x131622, 0.42, 0.92, "lacquer"),
    edge = mat("titanium", 0x435267, 0.76, 0.81),
    pulse = mat("sonar", 0xff1744, 0.18, 0.54, "energy", 1);
  const b = joint(root, "body"),
    h = joint(b, "head", 7, 21),
    core = joint(b, "weakCore", 11, 12),
    jet = joint(b, "thruster", -8, 14);
  // Fold a convex outline over a raised keel on each face.
  function scale(
    n: typeof b,
    m: typeof skin,
    z: number,
    r: number,
    outline: number[][],
  ) {
    const path = outline.map(([x, y]) => new T.Vector2(x, y));
    if (T.ShapeUtils.isClockWise(path)) path.reverse();
    const c = path
      .reduce((a, p) => a.add(p), new T.Vector2())
      .divideScalar(path.length);
    const points: number[] = [];
    for (const [i, p] of path.entries()) {
      const q = path[(i + 1) % path.length];
      points.push(
        p.x,
        p.y,
        z,
        q.x,
        q.y,
        z,
        c.x,
        c.y,
        z + r,
        q.x,
        q.y,
        z,
        p.x,
        p.y,
        z,
        c.x,
        c.y,
        z - r,
      );
    }
    const g = new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(points, 3),
    );
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        points.filter((_, i) => i % 3 !== 2).map((x) => x / 12),
        2,
      ),
    );
    g.computeVertexNormals();
    part(n, m, g, 0, 0, 0);
  }
  scale(b, dark, 0, 15, [
    [-10, 14],
    [-6, -3],
    [1, -6],
    [10, 8],
    [11, 17],
    [4, 23],
    [-5, 21],
  ]);
  for (let i = 0; i < 5; i++) {
    const x = -3 - i * 2,
      y = 21 - i * i * 0.65;
    scale(b, i % 2 ? edge : armor, 0, 5, [
      [x + 4, y - 4],
      [x - 3, y - 6],
      [x - 8, y + 10 - i],
      [x - 1, y + 3],
    ]);
  }
  scale(h, skin, 0, 7, [
    [-9, 4],
    [-3, -3],
    [10, -2],
    [12, 1],
    [2, 7],
    [-5, 8],
  ]);
  scale(h, edge, 0, 3, [
    [-15, 13],
    [-6, 4],
    [12, 0],
    [5, 5],
  ]);
  scale(h, armor, 0, 4, [
    [-3, -2],
    [7, -8],
    [11, -6],
    [6, -4],
  ]);
  for (const s of k.sides) {
    scale(h, armor, s * 4, 3, [
      [-12, 9],
      [-3, 0],
      [11, 1],
      [4, 5],
    ]);
    scale(h, light, s * 5.7, 1.1, [
      [2, 3.6],
      [9, 0.1],
      [6, 2.4],
    ]);
    scale(h, pulse, s * 3, 1, [
      [2, -1],
      [10, -1],
      [6, -4],
    ]);
    for (let i = 0; i < 6; i++) {
      const x = 3 + i * 1.36;
      scale(h, i % 2 ? hot : steel, s * 3.3, 0.55, [
        [x, -1],
        [x + 1, -1],
        [x + 0.8, -3 - (i % 2)],
      ]);
    }
    for (let i = 0; i < 5; i++) {
      const y = i * 3;
      scale(b, i % 2 ? armor : edge, s * (5 + i * 0.8), 3, [
        [-6, y + 4],
        [4, y - 2],
        [10, y],
        [3, y + 4],
      ]);
    }
    scale(jet, brass, s * 5, 4, [
      [-9, 5],
      [-7, -4],
      [3, -1],
      [2, 3],
    ]);
    scale(jet, light, s * 5, 2, [
      [-9, 4],
      [-8, -2],
      [-7, 3],
    ]);
    scale(core, light, s * 3, 3, [
      [-2, 4],
      [4, 1],
      [2, -4],
      [-2, -2],
    ]);
    scale(core, pulse, s * 5, 2, [
      [0, 3],
      [4, 1],
      [2, -3],
      [-1, -1],
    ]);
  }
  scale(core, brass, 0, 7, [
    [-5, 5],
    [2, 4],
    [3, 0],
    [1, -5],
    [-5, -4],
  ]);
  scale(core, hot, 0, 5, [
    [1, 3],
    [5, 0],
    [1, -3],
  ]);
  const arm = joint(b, "armR", 0, 16, 13),
    elbow = joint(arm, "elbowR", -6, -13, 4),
    claw = joint(elbow, "clawR", 13, -9, 1);
  scale(arm, skin, 2, 6, [
    [4, 1],
    [-3, -14],
    [-9, -13],
    [-6, 1],
  ]);
  scale(arm, armor, 2, 8.51999998, [
    [-15, 12],
    [-8, -3],
    [0, -6],
    [6, 0],
    [3, 5],
  ]);
  scale(arm, edge, 8, 2, [
    [-11, 6],
    [-4, -2],
    [4, 0],
    [0, 4],
  ]);
  scale(arm, light, 10, 0.4, [
    [-4, 2],
    [2, 1],
    [-1, 2.5],
  ]);
  scale(elbow, dark, 0, 3.6, [
    [-4, 1],
    [-1, -4],
    [4, -2],
    [2, 3],
    [-2, 3],
  ]);
  scale(elbow, skin, 1, 5, [
    [-4, 1],
    [1, -6],
    [14, -12],
    [14, -6],
    [4, 1],
  ]);
  scale(elbow, edge, 4, 2, [
    [-8, 6],
    [3, -6],
    [12, -9],
    [7, -2],
  ]);
  scale(elbow, light, 5, 0.7, [
    [1, -2],
    [12, -9],
    [7, -5],
  ]);
  scale(claw, armor, 0, 5, [
    [-3, 2],
    [4, 4],
    [7, -2],
    [1, -5],
    [-4, -2],
  ]);
  for (const i of [-1, 0, 1]) {
    const f = joint(claw, "talon" + (i + 1) + "R", 1, -i * 2, i * 2.3),
      x = 12 + i * 3;
    scale(f, edge, 0, 2, [
      [0, 2],
      [x, -3],
      [x + 1, -7],
      [1, -2],
    ]);
    scale(f, brass, 0, 1.4, [
      [x - 3, -3],
      [x + 1, -6],
      [x - 2, -15],
      [x - 3, -8],
    ]);
    scale(f, light, 0, 1, [
      [x + 1, -6],
      [x + 1.8, -8],
      [x - 2, -15],
    ]);
  }
  const leg = joint(b, "legR", 0, -2, 6),
    knee = joint(leg, "shinR", 6, -11, 3),
    foot = joint(knee, "footR", -9, -14, 1);
  scale(leg, skin, 2, 6, [
    [-5, 3],
    [4, -14],
    [10, -11],
    [4, 0],
  ]);
  scale(leg, armor, 5, 3, [
    [-4, 4],
    [1, -6],
    [8, -10],
    [5, -2],
  ]);
  scale(knee, dark, 0, 3.4, [
    [-3, 3],
    [3, 2],
    [2, -3],
    [-4, -2],
  ]);
  scale(knee, skin, 1, 4, [
    [3, 2],
    [0, -8],
    [-9, -16],
    [-12, -11],
    [-4, 0],
  ]);
  scale(knee, edge, 3, 2, [
    [-12, -4],
    [-9, -13],
    [2, 2],
    [-5, -2],
  ]);
  scale(knee, armor, 4, 2, [
    [4, 3],
    [2, -5],
    [-3, -2],
    [-2, 2],
  ]);
  shell(
    foot,
    skin,
    0,
    0,
    0,
    [
      [-4, -5.91],
      [9, -5.91],
      [6, -2],
      [0, 2],
      [-3, 1],
    ],
    6,
  );
  for (const i of [-1, 0, 1])
    scale(foot, light, 3 * i, 1.6, [
      [4, -2],
      [9, -2],
      [13 - i * i, -6],
      [6, -5],
    ]);
  function reflect(n: typeof b, p: typeof b) {
    const [x, y, z] = n.getTranslation(),
      l = joint(p, n.getName().slice(0, -1) + "L", x, y, -z);
    for (const [m, gs] of k.parts.get(n)!)
      for (const src of gs) {
        const g = src.clone().scale(1, 1, -1);
        for (const a of Object.values(g.attributes))
          for (let i = 0; i < a.array.length; i += 3 * a.itemSize)
            for (let j = i; j < i + a.itemSize; j++)
              [a.array[j], a.array[j + a.itemSize]] = [
                a.array[j + a.itemSize],
                a.array[j],
              ];
        part(l, m, g, 0, 0, 0);
      }
    for (const child of n.listChildren()) reflect(child, l);
  }
  reflect(arm, b);
  reflect(leg, b);

  let tail = joint(b, "tail", -4, -1);
  for (const [i, y] of [-5, -4, -1, 3, 6].entries()) {
    const r = 5 - i * 0.68;
    scale(tail, skin, 0, r + 1, [
      [2, r],
      [2, -r],
      [-8, y - r + 0.6],
      [-8, y + r - 0.6],
    ]);
    scale(tail, armor, 0, r, [
      [-1, 0],
      [-7, y],
      [-10, y + r + 4],
      [-4, r + y / 2],
    ]);
    for (const s of k.sides)
      scale(tail, edge, s * r * 0.66, 1.5, [
        [1, 0],
        [-7, y - 1],
        [-5, y + 2],
      ]);
    tail = joint(tail, "tail" + (i + 1), -7, y);
  }
  scale(tail, edge, 0, 2, [
    [2, -2],
    [-5, 4],
    [-7, 13],
    [0, 4],
  ]);
  scale(tail, light, 0, 1, [
    [-3, 1],
    [-6, 5],
    [-7, 13],
  ]);
  fitEnvelope(k);
}
