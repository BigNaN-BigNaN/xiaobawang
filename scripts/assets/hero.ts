import * as T from "three";
import type { Kit } from "./geometry";
export function hero(k: Kit) {
  const {
    name,
    root,
    joint,
    part,
    plate,
    lathe,
    bolt,
    sides,
    half,
    oval,
    shell,
    tube,
    form,
    ring,
    mat,
    steel,
    dark,
    brass,
    rust,
    rock,
    cloth,
    armor,
    light,
    pink,
    hot,
  } = k;

  const { body, head, grip } = ninja(k);
  const mask = mat("midnight", 0x10131c, 0.12, 1, "cloth");
  form(
    head,
    cloth,
    [
      [0, -2.06],
      [1.15, -2],
      [1.72, -1],
      [1.94, 0.2],
      [1.84, 1.13],
      [1.59, 1.59],
      [1.25, 1.86],
      [0.58, 2.13],
      [0, 2.2],
    ],
    0,
    0,
    0,
    0.89,
  );
  oval(head, mat("brow", 0x0c111b, 0, 1), 1.14, 0.12, 0, 1.12, 0.81, 1.58);
  form(
    head,
    mask,
    [
      [0, -2.15],
      [1.25, -1.79],
      [1.83, -0.8],
      [2.01, -0.18],
      [1.6, -0.1],
    ],
    0.24,
    0,
    0,
    0.83,
  );
  form(
    head,
    steel,
    [
      [1.83, 0.55],
      [2.07, 0.59],
      [2.12, 0.73],
      [1.99, 1.22],
      [1.82, 1.37],
      [1.7, 1.29],
    ],
    0,
    0,
    0,
    0.91,
  );
  for (const s of sides) {
    const socket = mat("obsidian" + s, 0x040915, 0.15, 0.8);
    // The luminous insert follows the same cheek arc as the wider dark recess.
    for (const [material, radius, offset] of [
      [socket, 0.28, -0.058],
      [light, 0.137, 0.116],
    ] as const) {
      k.tendon(
        head,
        material,
        [1.51 + offset, 0.385, s * 1.34, 0.012],
        [1.87 + offset, 0.233, s * 1.05, radius],
        [2.105 + offset, 0.135, s * 0.65, radius * 0.86],
        [2.19 + offset, 0.09, s * 0.29, 0.009],
      );
    }
    k.tendon(
      head,
      mask,
      [0.6, 0.49, s * 1.81, 0.08],
      [1.54, 0.59, s * 1.54, 0.22],
      [2.18, 0.45, s * 0.9, 0.2],
      [2.39, 0.24, s * 0.16, 0.11],
    );
    for (let j = 0; j < 3; j++)
      k.tendon(
        head,
        armor,
        [-1.64, 0.28, s * 0.81, 0.05],
        [-1.24, 1.31, s * 0.94, 0.11],
        [-0.35, 2.05 - j * 0.14, s * (0.24 + j * 0.39), 0.06],
        [0.94, 1.65, s * 0.73, 0.02],
      );
    shell(
      head,
      dark,
      -0.27,
      0.86,
      s * 1.76,
      [
        [-0.93, 0.32],
        [0.37, 0.45],
        [0.84, 0.03],
        [0.21, -0.36],
        [-0.82, -0.21],
      ],
      0.19,
      0,
      0.05,
    );
    oval(head, brass, -0.48, 0.91, s * 1.94, 0.19, 0.19, 0.09);
    for (let j = 0; j < 3; j++)
      k.tendon(
        head,
        brass,
        [2.18, 0.74 + j * 0.14, s * 0.05, 0.075],
        [2.04, 0.83 + j * 0.15, s * 0.65, 0.064],
        [1.62, 0.76 + j * 0.21, s * 1.4, 0.012],
      );
    shell(
      head,
      armor,
      0,
      0,
      s * 1.57,
      [
        [-1, 0.43],
        [0.52, 0.44],
        [1.25, -0.66],
        [0.43, -1.53],
        [-0.34, -1.1],
      ],
      0.18,
    );
    tube(
      head,
      brass,
      0.054,
      [-1, 0.59, s * 1.57],
      [0.15, 0.58, s * 1.83],
      [1.65, 0.51, s * 1.05],
      [2, 0.42, 0],
    );
    oval(head, brass, 0.4, 0.91, 1.77 * s, 0.14, 0.14, 0.1);
  }
  part(
    head,
    brass,
    new T.OctahedronGeometry(1).scale(0.29, 0.62, 0.39),
    2.1,
    1,
    0,
  );

  const red = mat("indigo", 0x87091c, 0.04, 1, "cloth"),
    hem = mat("silk", 0xb50e27, 0.1, 0.86, "cloth");
  for (const s of sides) {
    shell(
      body,
      red,
      0,
      10.38,
      s * 1.32,
      [
        [-2.5, 1.1],
        [0.7, 0.55],
        [2.1, 0.85],
        [1.7, -0.56],
        [-0.2, -1],
        [-2.4, -0.25],
      ],
      1.28,
      -0.08,
      0.08,
    );
    tube(
      body,
      hem,
      0.065,
      [-2.3, 10.8, s * 1.98],
      [0, 10.35, s * 2],
      [1.82, 10.68, s * 1.98],
    );
    // Swept silver horns converge on the forehead crest.
    k.tendon(
      head,
      brass,
      [2.23, 0.56, 0.03 * s, 0.06],
      [2.19, 1.18, 0.32 * s, 0.18],
      [1.55, 1.64, 1.06 * s, 0.025],
    );
  }
  let parent = joint(body, "scarfTail1", -1.7, 10.12);
  const wave = [0, 1.56, 1.15, 2.54, 2.2, 3.05];
  for (let i = 0; i < 5; i++) {
    if (i === 2) parent = joint(parent, "scarfTail2", -3.4);
    parent = joint(parent, "scarfSeg" + (i + 1), i === 0 || i === 2 ? 0 : -3.4);
    for (const s of sides) {
      const fold = (j: number) =>
        wave[j] + s * [0.49, 0.77, 1.33, 1.12, 1.6, 2.06][j];
      const y = fold(i),
        end = fold(i + 1),
        mid = (y + end) / 2 + 0.38 * Math.cos(i * 2 + s),
        w = 0.68 - i * 0.054;
      shell(
        parent,
        red,
        0,
        0,
        s * 0.27,
        [
          [0.23, y + w],
          [-1.65, mid + w + 0.16],
          [-3.52, end + (i === 4 ? 0.06 : w - 0.05)],
          [-(i === 4 ? 2.39 : 3.55), end - 0.11],
          [-(i === 4 ? 3.1 : 3.52), end - w],
          [-1.55, mid - w],
          [0.23, y - w],
        ],
        0.16,
        0,
        0.035,
      );
      tube(
        parent,
        hem,
        0.052,
        [0, y + 0.22, s * 0.39],
        [-1.67, mid + 0.34, s * 0.43],
        [-3.31, end + 0.1, s * 0.39],
      );
    }
  }
  // Fit the torn tips inside the original bind envelope.
  for (const g of [...k.parts.get(parent)!.values()].flat())
    g.scale(0.90968, 1, 1);
  lathe(grip, mask, -0.56, 0, 0, 0.38, 5.8, 0.38, half);
  for (let i = -3; i <= 2; i += 0.52)
    for (const s of sides)
      tube(
        grip,
        dark,
        0.053,
        [i - 0.22, -0.32, 0.21 * s],
        [i, 0.02, 0.39 * s],
        [i + 0.22, 0.32, 0.21 * s],
      );
  lathe(grip, brass, 2.48, 0, 0, 1.19, 0.34, 1.19, half, 0, 8);
  for (const x of [-3.42, 2.15, 2.84])
    lathe(grip, steel, x, 0, 0, 0.5, 0.32, 0.5, half);
  const blade = joint(grip, "katanaBlade", 2.93);
  for (const power of [false, true]) {
    const n = joint(blade, power ? "swordBladePower" : "swordBladeNormal");

    const l = power ? 30 : 21,
      path = new T.Shape();
    path.moveTo(0, -0.47);
    path.quadraticCurveTo(l * 0.84, -0.5, l, 1.88);
    path.quadraticCurveTo(l * 0.54, 0.43, 0, 0.42);
    path.closePath();
    part(
      n,
      power ? mat("blueSteelBlade", 0x79caeb, 0.88, 0.46) : steel,
      new T.ExtrudeGeometry(path, {
        depth: 0.14,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 2,
      }).translate(0, 0, -0.07),
      0,
      0,
      0,
    );
    for (const s of sides)
      tube(
        n,
        dark,
        0.052,
        [0, 0.14, 0.13 * s],
        [l * 0.38, 0.24, 0.13 * s],
        [l * 0.73, 0.65, 0.13 * s],
        [l * 0.91, 1.39, 0.13 * s],
      );
    if (power) {
      const cyan = mat("ionEdge", 0x64faff, 0.18, 0.51, "energy", 1),
        gold = mat("giltRune", 0xdafaff, 0.34, 0.78, "energy", 0.83);
      const edge = new T.QuadraticBezierCurve3(
        new T.Vector3(0, -0.47, 0),
        new T.Vector3(l * 0.84, -0.5, 0),
        new T.Vector3(l, 1.88, 0),
      );
      part(n, cyan, new T.TubeGeometry(edge, 32, 0.178, 6), 0, 0, 0);
      for (const side of sides) {
        k.tendon(
          n,
          gold,
          [0, 0.32, side * 0.13, 0.058],
          [7, 0.34, side * 0.16, 0.056],
          [9, 1.04, side * 0.16, 0.06],
          [10, 0.41, side * 0.13, 0.051],
          [17, 0.6, side * 0.16, 0.05],
          [20, 1.6, side * 0.16, 0.07],
          [21, 0.85, side * 0.13, 0.043],
          [28, 1.56, side * 0.13, 0.008],
        );
        for (let j = 0; j < 4; j++)
          tube(
            n,
            gold,
            0.042,
            [0.5 + j * 0.53, -0.27, side * 0.126],
            [0.87 + j * 0.53, 0.07, side * 0.126],
          );
      }
    }
  }
}

function ninja(k: Kit) {
  const { joint, root, part, sides, cloth, armor, dark, brass, shell } = k;
  const hip = joint(root, "pelvis", 0, -1),
    body = joint(hip, "torso"),
    head = joint(body, "head", 0.32, 13.25);
  joint(root, "contactShadow", 0, -18.2, 5.8);
  // Eight-sided sections, with fore/aft offsets for calf and thigh flexion.
  function facet(node: typeof root, m: typeof cloth, rows: number[][]) {
    const g = new T.LatheGeometry(
      rows.map(([y, r]) => new T.Vector2(r, y)),
      8,
    );
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [, , z, x = 0] = rows[i % rows.length];
      p.setXYZ(i, p.getX(i) + x, p.getY(i), p.getZ(i) * z);
    }
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    part(node, m, flat, 0, 0, 0);
  }
  facet(hip, cloth, [
    [-2, 0, 1],
    [-1.3, 2, 1.46],
    [1, 2.1, 1.24],
  ]);
  facet(body, cloth, [
    [0, 2, 1.2],
    [2, 1.75, 1.19],
    [6, 2.6, 1.38],
    [8, 2.7, 1.45],
    [10, 1.55, 1],
    [12, 1.2, 1],
  ]);
  facet(body, dark, [
    [0.1, 2.31, 1.3],
    [1.36, 2.26, 1.24],
    [1.62, 1.9, 1.24],
  ]);
  for (let j = 0; j < 3; j++)
    facet(body, armor, [
      [1.5 + j * 1.17, 1.83 + j * 0.19, 1.22],
      [2.47 + j * 1.17, 2.19 + j * 0.23, 1.23],
      [2.86 + j * 1.17, 1.82 + j * 0.2, 1.25],
    ]);
  facet(body, dark, [
    [4.6, 2.15, 1.24],
    [6.4, 3.14, 1.27],
    [7.88, 3.26, 1.31],
    [9.55, 1.79, 1.52],
  ]);
  for (const s of sides) {
    const id = s > 0 ? "R" : "L",
      arm = joint(body, "arm" + id, 0, 8, s * 3.55),
      elbow = joint(arm, "forearm" + id, 0, -6),
      leg = joint(hip, "leg" + id, 0, 0, s * 1.57),
      shin = joint(leg, "shin" + id, 0, -8),
      pad = joint(arm, "shoulder" + id),
      hand = joint(elbow, "wrist" + id, 0, -5.72),
      foot = joint(shin, "ankle" + id, 0, -8);
    shell(
      body,
      armor,
      0,
      0,
      s * 2.21,
      [
        [-1.4, 8.6],
        [1.68, 9.3],
        [3.17, 7.76],
        [2.86, 6.2],
        [0.25, 5.3],
        [-1.67, 7.63],
        [-0.72, 6.24],
      ],
      0.92,
      0,
      0.18,
    );
    facet(arm, cloth, [
      [-6.7, 0.74, 1],
      [-4, 1.27, 0.92],
      [-0.5, 1.46, 0.96],
      [1, 0.6, 1],
    ]);
    shell(
      pad,
      armor,
      0,
      0,
      s * 0.2091,
      [
        [-1.68, -1.1],
        [-1.76, 0.12],
        [-1.54, 1],
        [0.36, 1.72],
        [1.69, 0.83],
        [1.94, -0.22],
        [1.72, -1.04],
        [0.1, -2.28],
      ],
      2.7,
      0,
      0.2,
    );
    facet(hand, cloth, [
      [-1.28, 0, 1],
      [-0.94, 1, 0.83],
      [0.42, 0.9, 0.8],
    ]);
    facet(elbow, cloth, [
      [-5.3, 0.9, 0.8],
      [0, 1, 1],
    ]);
    facet(elbow, armor, [
      [-5.22, 0.85, 1],
      [-2.17, 1.42, 0.84, -0.3],
      [0.33, 1, 1],
      [0.63, 0.71, 1],
    ]);
    shell(
      elbow,
      dark,
      0,
      0,
      s * 0.83,
      [
        [-2, 1],
        [-0.33, -0.5],
        [0.51, -4.66],
        [-1.08, -3.9],
      ],
      0.41,
    );
    facet(leg, cloth, [
      [-8.6, 0.82, 1, 0.3],
      [-6.7, 1.43, 0.83, 0.45],
      [-3.1, 1.97, 0.75, 0.14],
      [-0.68, 1.62, 0.89],
      [0.44, 0.7, 1],
    ]);
    shell(
      leg,
      dark,
      0,
      -2,
      s * 1.25,
      [
        [-2, 1.75],
        [1.34, 1.5],
        [0.35, -1.8],
        [-1.64, -2.83],
      ],
      0.56,
    );
    facet(shin, cloth, [
      [-9, 1, 0.98],
      [-6.3, 0.87, 1, -0.46],
      [-3.12, 1.42, 0.79, -0.62],
      [0, 1.08, 1, 0.32],
    ]);
    shell(
      shin,
      armor,
      0,
      0,
      0,
      [
        [0.12, 1.26],
        [1.92, 0.66],
        [1.46, -1.18],
        [0.35, -2.09],
        [-0.62, -0.26],
      ],
      1.98,
    );
    shell(
      shin,
      dark,
      0,
      0,
      0,
      [
        [-1.45, -1.62],
        [1.23, -2.12],
        [0.46, -7.79],
        [-0.76, -7.25],
        [-1.69, -4.62],
        [-1.83, -2.88],
      ],
      1.98,
    );
    shell(
      shin,
      armor,
      0,
      0,
      s * 0.99,
      [
        [1, -2],
        [-0.75, -3.52],
        [-0.58, -7.22],
        [0.28, -6.55],
      ],
      0.23,
    );
    shell(
      foot,
      cloth,
      0,
      0,
      0,
      [
        [-1.61, -9.5691],
        [3.61, -9.5691],
        [3.19, -8.83],
        [0.56, -7.76],
        [-1.16, -7.26],
      ],
      1.92,
    );

    // Sculpt the relaxed stance into the mesh without moving animation pivots.
    for (const n of [arm, elbow, leg, shin, pad, foot]) {
      for (const g of [...k.parts.get(n)!.values()].flat()) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i),
            z = p.getZ(i);
          const spread =
            n === arm || n === pad
              ? 0.13 * Math.max(0, -y)
              : n === elbow
                ? 0.78 * Math.max(0, 1 + y / 6)
                : n === leg
                  ? -0.095 * y
                  : 0.76 - 0.062 * y;
          const taper =
            n === shin || n === foot
              ? 1 - 0.28 * Math.exp(-((y + 6.4) ** 2) / 3)
              : (n === arm || n === pad) && y > 0
                ? 1 - 0.22 * y
                : 1;

          // Cut the rear corners and pinch the greaves at the ankle.
          const cut =
            n === pad
              ? Math.max(0, -p.getX(i) - 0.5) * 0.32
              : n === shin
                ? Math.max(0, -y - 3) * 0.055
                : 0;

          if (n === pad) {
            const outer = Math.max(0, s * z);
            p.setY(i, y - 0.39 * outer);
            p.setX(i, p.getX(i) * (1 - 0.17 * outer) + 0.12 * outer);
          }
          p.setZ(i, z * (taper - cut) + s * spread);
        }
        if (n === foot) g.translate(0, 8, 0);
        g.computeVertexNormals();
      }
    }
  }
  const grip = joint(
    body
      .listChildren()
      .find((n) => n.getName() === "armR")!
      .listChildren()[0],
    "swordPivot",
    0,
    -6,
  );
  return { body, head, grip };
}
// Shared animation pivots follow the existing foot solver. Clothing and weapons are separate.
export function rig(k: Kit) {
  const {
    root,
    joint,
    form,
    oval,
    ring,
    tube,
    shell,
    cloth,
    dark,
    steel,
    armor,
    brass,
    sides,
    name,
  } = k;
  const heavy = name !== "ryu",
    hip = joint(root, "pelvis", 0, -1),
    body = joint(hip, "torso"),
    head = joint(body, "head", 0.32, 13.25);
  joint(root, "contactShadow", 0, -18.2, 5.8);
  form(
    hip,
    cloth,
    [
      [0, -2],
      [1.86, -1.34],
      [2.47, -0.36],
      [2.38, 1],
      [0, 1.4],
    ],
    0,
    0,
    0,
    1.27,
  );
  form(
    body,
    cloth,
    [
      [2, 0],
      [2.02, 2.37],
      [2.32, 4],
      [2.94, 6.34],
      [2.89, 7.8],
      [2.2, 9],
      [1.47, 9.8],
      [1.3, 11.7],
    ],
    0,
    0,
    0,
    heavy ? 1.52 : 1.29,
  );
  form(
    body,
    dark,
    [
      [2.53, 0.17],
      [2.58, 0.46],
      [2.44, 1.54],
      [2.02, 1.63],
    ],
    0,
    0,
    0,
    1.25,
  );
  oval(body, brass, 2.49, 0.94, 0, 0.28, 0.64, 0.93);
  // Wrap a ridged cuirass over the rib cage, dipping at the sternum.
  const cuirass = new T.LatheGeometry(
    [
      [2.29, 4.9],
      [2.92, 5.7],
      [3.19, 6.24],
      [3.35, 7.76],
      [3.19, 8.11],
      [2.44, 8.98],
      [1.37, 9.62],
    ].map(([x, y]) => new T.Vector2(x, y)),
    36,
  );
  const pos = cuirass.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      y = pos.getY(i);
    pos.setXYZ(
      i,
      x * (heavy ? 1.13 : 1),
      y + 0.24 * Math.abs(z) - 0.44 * Math.exp(-z * z),
      z * (heavy ? 1.46 : 1.21),
    );
  }
  cuirass.computeVertexNormals();
  k.part(body, heavy ? armor : dark, cuirass, 0, 0, 0);
  for (let i = 0; i < 5; i++)
    oval(
      body,
      steel,
      -3.22 + 0.12 * Math.abs(i - 2),
      5.7 + i * 0.71,
      0,
      0.27,
      0.29,
      0.54,
    );
  for (const s of sides) {
    const id = s > 0 ? "R" : "L",
      arm = joint(body, "arm" + id, 0, 8, s * (heavy ? 4.36 : 3.55)),
      elbow = joint(arm, "forearm" + id, 0, -6),
      leg = joint(hip, "leg" + id, 0, 0, s * 1.57),
      knee = joint(leg, "shin" + id, 0, -8);
    if (!heavy) {
      for (let j = 0; j < 3; j++) {
        const y = -0.68 * j;
        shell(
          hip,
          j === 1 ? armor : dark,
          0,
          y,
          s * (2.82 + j * 0.21),
          [
            [-2.21, 0.53],
            [1.86, 0.83],
            [2.11, -0.08],
            [0.58, -1.31],
            [-1.91, -0.73],
          ],
          0.51,
          0.1,
          0.12,
        );
        tube(
          hip,
          steel,
          0.061,
          [-1.82, y - 0.71, s * (3.2 + j * 0.21)],
          [0.56, y - 1.23, s * (3.2 + j * 0.21)],
          [2, y - 0.07, s * (3.2 + j * 0.21)],
        );
      }
      for (const t of sides)
        k.part(
          hip,
          dark,
          new T.ExtrudeGeometry(
            new T.Shape(
              [
                [-1.19, 0],
                [1.18, 0.43],
                [1.32, -1.62],
                [0.43, -2.63],
                [-1.19, -1.71],
              ].map(([x, y]) => new T.Vector2(x, y)),
            ),
            {
              depth: 0.29,
              bevelSize: 0.09,
              bevelThickness: 0.09,
              bevelSegments: 2,
            },
          )
            .rotateY(t * 1.57 - s * 0.42)
            .rotateZ(t * 0.18),
          2.02 * t,
          0.53,
          s * 1.24,
        );
      k.tendon(
        body,
        armor,
        [-1.46, 9.04, s * 2.24, 0.46],
        [-2.41, 7.39, s * 2.59, 0.71],
        [-2.07, 5.19, s * 1.98, 0.48],
        [-1.87, 2.34, s * 1.04, 0.08],
      );

      tube(
        body,
        armor,
        0.38,
        [-1.44, 9, s * 2.78],
        [-3.14, 7.62, s * 1.82],
        [-3.14, 6.2, s * 0.83],
        [-2.68, 5, s * 0.32],
      );
      tube(
        body,
        steel,
        0.105,
        [-2.6, 8.83, s * 2.28],
        [-3.38, 7.42, s * 1.16],
        [-3.39, 6.27, s * 0.47],
      );
      tube(
        body,
        armor,
        0.42,
        [0.31, 9.2, s * 3.58],
        [2.59, 8.72, s * 2.62],
        [3.28, 7.3, s * 1.31],
        [3.4, 6.15, s * 0.16],
      );
      for (let i = 0; i < 3; i++)
        oval(
          body,
          dark,
          1.87 + i * 0.17,
          2.71 + i * 1.1,
          s * 0.92,
          0.65,
          0.82,
          1.32,
          0.26,
        );
      tube(
        body,
        brass,
        0.12,
        [-1, 9, s * 2.6],
        [2, 8.45, s * 2.4],
        [3.37, 7, s * 1.54],
        [2.89, 5.64, 0],
      );
      tube(
        body,
        dark,
        0.31,
        [-1, 9, s * 2.9],
        [0.6, 7, s * 3.6],
        [1.7, 5, s * 2.44],
        [2.5, 3, 0],
      );
    }
    form(
      arm,
      cloth,
      [
        [0.88, -6.3],
        [1.16, -5],
        [1.51, -3.22],
        [1.38, -2.4],
        [1.65, -0.54],
        [1.42, 0.62],
        [0.76, 1.35],
        [0, 1.45],
      ],
      0,
      0,
      0,
      0.92,
    );
    const pad = joint(arm, "shoulder" + id);
    if (!heavy) {
      for (let layer = 0; layer < 3; layer++) {
        const g = new T.LatheGeometry(
          [
            [0, -0.52],
            [1.9, -0.71],
            [1.97, -0.53],
            [1.86, -0.22],
            [1.54, 0.32],
            [0.91, 0.65],
            [0, 0.76],
          ].map(([x, y]) => new T.Vector2(x, y)),
          24,
        );
        const v = g.attributes.position;
        for (let j = 0; j < v.count; j++)
          v.setY(
            j,
            v.getY(j) - 0.36 * s * v.getZ(j) - 0.13 * Math.abs(v.getX(j)),
          );
        g.computeVertexNormals();
        k.part(pad, layer === 0 ? armor : dark, g, 0, 0.93 - layer * 0.69, 0);
        k.tendon(
          pad,
          layer === 0 ? brass : steel,
          [-1.85, -0.03 - layer * 0.69, s * 0.44, 0.04],
          [-1.33, -0.42 - layer * 0.69, s * 1.43, 0.069],
          [0.12, -0.55 - layer * 0.69, s * 1.94, 0.09],
          [1.39, -0.44 - layer * 0.69, s * 1.38, 0.062],
          [1.85, -0.01 - layer * 0.69, s * 0.48, 0.03],
        );
      }
      oval(pad, brass, 0, -0.08, s * 1.9355, 0.22, 0.22, 0.12);
    } else {
      oval(pad, armor, 0, 0.23, s * 0.31, 1.89, 1.62, 1.56);
      tube(
        pad,
        steel,
        0.12,
        [-1.46, 0.36, s * 1.89],
        [-0.55, 1.1, s * 1.94],
        [1.21, 0.89, s * 1.91],
      );
      oval(pad, brass, 0, 0.02, s * 1.91, 0.34, 0.34, 0.14);
      for (let i = 0; i < (heavy ? 3 : 2); i++)
        shell(
          pad,
          i === 0 ? armor : dark,
          0,
          -i * 0.82,
          s * (1.49 - i * 0.16),
          [
            [-1.82, 0.48],
            [-0.6, 1.32],
            [1.18, 1.14],
            [1.78, 0.08],
            [0.85, -0.93],
            [-1.36, -0.78],
          ],
          0.62,
        );
    }
    for (let i = 0; i < 3; i++)
      tube(
        leg,
        dark,
        0.12,
        [-1.39 + i * 0.13, -3.29 - i * 0.68, s * 0.73],
        [0, -3.91 - i * 0.66, s * (1.53 - i * 0.13)],
        [1.36 - i * 0.12, -3.64 - i * 0.67, s * 0.67],
      );
    tube(
      leg,
      brass,
      0.081,
      [-1.21, -1.05, s * 1.22],
      [-1.37, -2.44, s * 1.16],
      [-1.21, -3.84, s * 1.03],
    );
    oval(elbow, dark, -0.22, 0, 0, 1.27, 1.29, 1.16);
    form(
      elbow,
      armor,
      [
        [0.78, -5.16],
        [0.94, -3.94],
        [1.31, -2.18],
        [1.34, -1],
        [1.04, 0],
      ],
      0,
      0,
      0,
      0.92,
    );
    shell(
      elbow,
      steel,
      0,
      0,
      s * 1.06,
      [
        [-1, 0.14],
        [0.76, -0.53],
        [0.7, -2.78],
        [0.11, -4.53],
        [-0.65, -3.12],
      ],
      0.21,
    );
    ring(elbow, brass, 0, -4.53, 0, 0.91, 0.14, Math.PI / 2);
    const hand = joint(elbow, "wrist" + id, 0, -5.72);
    oval(hand, dark, 0, 0, 0, 1.02, 1.21, 0.91);
    for (let j = 0; j < 4; j++)
      oval(hand, armor, 0.56, 0.53 - j * 0.39, s * 0.54, 0.59, 0.22, 0.38);
    form(
      leg,
      cloth,
      [
        [1, -8.17],
        [1.27, -6.91],
        [1.43, -6.72],
        [1.35, -6.44],
        [1.81, -4.13],
        [1.98, -2.15],
        [1.84, -1],
        [1.54, 0.37],
        [0, 0.87],
      ],
      0,
      0,
      0,
      0.84,
    );
    oval(leg, dark, 0, -2.53, s * 1.23, 1.47, 2.13, 0.56, 0.22);
    form(
      knee,
      dark,
      [
        [0.96, -8.76],
        [1.02, -6.22],
        [1.46, -3.64],
        [1.62, -2.47],
        [1.18, 0],
      ],
      -0.12,
      0,
      0,
      0.86,
    );
    oval(knee, dark, 0.53, -3.36, 0, 1, 3.58, 1.12, -0.09);
    oval(knee, armor, 0.47, 0, 0, 1.37, 1.46, 1.43);
    shell(
      knee,
      armor,
      0,
      0,
      s * 1.28,
      [
        [-1, -1],
        [1.39, -0.61],
        [1.03, -4.81],
        [0.36, -7],
        [-0.77, -4.21],
      ],
      0.25,
    );
    tube(
      knee,
      steel,
      0.14,
      [1.64, -0.25, 0],
      [1.44, -2.9, 0],
      [0.89, -6.64, 0],
    );
    for (const y of [-5.83, -6.44])
      ring(knee, brass, 0, y, 0, 1.08, 0.11, Math.PI / 2);
    tube(
      knee,
      brass,
      0.081,
      [-0.7, -1.25, s * 1.55],
      [0.21, -2.08, s * 1.55],
      [0.36, -6.11, s * 1.55],
    );
    oval(knee, steel, 0.38, -1.38, s * 1.53, 0.28, 0.28, 0.09);
    oval(knee, dark, 0.86, -8.5, 0, 1.55, 0.94, 1.03, -0.48);
    const foot = joint(knee, "ankle" + id, 0, -8);
    oval(foot, dark, 0.3, -0.2, 0, 1.68, 1.25, 1.1, -0.31);
    oval(foot, armor, 2, -0.94, 0, 1.64, 0.62, 1.04, -0.04);
    shell(
      foot,
      dark,
      0,
      0,
      0,
      [
        [-1.34, -1.56],
        [3, -1.56],
        [3.62, -1.22],
        [2.36, -1],
        [-1.32, -1.05],
      ],
      1.92,
    );
  }
  const grip = joint(
    body
      .listChildren()
      .find((n) => n.getName() === "armR")!
      .listChildren()[0],
    "swordPivot",
    0,
    -6,
  );
  return { body, head, grip };
}
