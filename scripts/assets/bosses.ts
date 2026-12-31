import type { Kit } from "./geometry";
export function mantis(k: Kit) {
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

  const pelvis = joint(root, "pelvis"),
    thorax = joint(pelvis, "thorax", 0, 8),
    chest = joint(thorax, "chest"),
    head = joint(chest, "head", 5, 15),
    core = joint(chest, "weakCore", 10, -1, 0);
  core.setRotation([0, Math.SQRT1_2, 0, Math.SQRT1_2]);

  const enamel = mat("verdigris", 0x211b29, 0.68, 0.74),
    gunmetal = mat("gunmetal", 0x32303c, 0.78, 0.81),
    edge = mat("edge", 0x64414b, 0.83, 0.66),
    plasma = mat("plasmaCut", 0xff2414, 0.26, 0.44, "energy", 1),
    pulse = mat("weakPulse", 0xff391e, 0.18, 0.53, "energy", 1);
  const { tendon } = k;
  form(
    chest,
    dark,
    [
      [0, -11],
      [4, -10],
      [5, -5],
      [8, 2],
      [8.6, 6],
      [3.45, 10],
      [2.6, 15],
      [0, 16],
    ],
    0,
    0,
    0,
    0.85,
  );
  for (let i = 0; i < 6; i++) {
    const n = joint(chest, "abdomen" + i, -6 - i * 3, -6 - i * 1.83);
    const r = 7 - i * 0.75;
    form(
      n,
      i % 2 ? enamel : dark,
      [
        [0, -r],
        [r * 0.8, -r * 0.43],
        [r, 0.23 * r],
        [r * 0.74, 0.77 * r],
        [0, r],
      ],
      0,
      0,
      0,
      1,
      0.68,
    );
    shell(
      n,
      gunmetal,
      0,
      0,
      0,
      [
        [0, r * 0.54],
        [-r * 1.43, r * 1.39],
        [-r * 0.77, -0.6],
        [0, -1],
      ],
      r * 0.68,
    );
  }

  // Keep the pulse pivot. Local Z points forward after the quarter turn.
  form(
    core,
    pulse,
    [
      [0, -3.6],
      [2.7, -2.4],
      [4.65, -0.5],
      [4.4, 1],
      [2.7, 2.4],
      [0, 3],
    ],
    0,
    0,
    -3.15,
    0.68,
  );
  form(
    chest,
    enamel,
    [
      [0, -6],
      [3.5, -4],
      [4, 0],
      [3.8, 3],
      [0, 5],
    ],
    5,
    -1,
    0,
    1.12,
  );
  shell(
    head,
    enamel,
    0,
    0,
    0,
    [
      [-8, 6],
      [-1, 4],
      [4, 5],
      [8, 1],
      [5, -5],
      [1, -7],
      [-5, -1],
    ],
    8,
    0,
    0.41,
  );
  const center = new Set(
    [head, chest].flatMap((n) => [...k.parts.get(n)!.values()].flat()),
  );
  {
    const s = 1;
    for (let i = 0; i < 3; i++) {
      // Swept ribs frame narrow vents across the flanks and sternum.
      const y = 2.65 - i * 2.65;
      shell(
        chest,
        gunmetal,
        0,
        y,
        5.56,
        [
          [-4, 3.8],
          [1, 1.7],
          [6, 0.28],
          [10, 0.4],
          [9, -0.6],
          [5, -1.1],
          [0.5, -0.1],
        ],
        1.65,
        0,
        0.14,
      );
      tendon(
        chest,
        enamel,
        [5, y - 0.44, 5.73, 1.07],
        [9, y - 0.18, 4.1, 0.94],
        [10.4, y + 0.44, 1.6, 0.57],
        [10.3, y + 0.21, 0.24, 0.06],
      );
      tendon(
        chest,
        pulse,
        [0.5, y - 0.44, 6.3, 0.025],
        [3.7, y - 1.04, 5.85, 0.28],
        [7, y - 1.37, 4.9, 0.09],
      );
      shell(
        head,
        edge,
        5 + i,
        -3 - i * 0.68,
        s * 3.5,
        [
          [-1, 1],
          [1, 0.8],
          [1.1, -2.4],
        ],
        0.87,
      );
    }
    shell(
      head,
      gunmetal,
      0,
      0,
      s * 4,
      [
        [-6, 7],
        [2, 4],
        [8, 0],
        [3, -3],
        [-3, 0],
      ],
      2,
    );
    shell(
      head,
      plasma,
      0,
      0,
      s * 5.18,
      [
        [-1.6, 3.84],
        [3.6, 2.31],
        [7.7, -1.6],
        [3.5, -1.04],
        [0.5, 0.25],
      ],
      0.48,
    );
    for (let i = 0; i < 3; i++)
      lathe(
        head,
        hot,
        1.5 + i * 1.44,
        1.45 - i * 0.68,
        s * 5.54,
        0.63,
        0.24,
        0.42,
        0,
        half,
        6,
      );
    tendon(
      head,
      steel,
      [2, -1, s * 4, 1.7],
      [10, -3.4, s * 4, 0.94],
      [8.1, -8.4, s * 2, 0.04],
    );
    shell(
      head,
      edge,
      0,
      0,
      4.3,
      [
        [2, -0.85],
        [9, -2.5],
        [11, -6],
        [7, -4.3],
        [5, -4.6],
      ],
      1,
    );

    // Wrap the compound eye around the brow to keep the frontal slit visible.
    tendon(
      head,
      gunmetal,
      [5, 3, 4.4, 1.1],
      [7.6, 1.4, 3, 1.35],
      [8.34, -0.42, 0.38, 0.36],
    );
    tendon(
      head,
      hot,
      [6.48, 0.23, 5.33, 0.08],
      [8.25, 0.48, 3.79, 0.66],
      [8.66, -0.27, 2.11, 0.59],
      [8.43, -0.86, 0.65, 0.046],
    );
    tendon(
      head,
      edge,
      [6.81, -1.72, 4, 0.28],
      [8.45, -1.34, 2.48, 0.69],
      [8.09, -4.71, 0.79, 0.048],
    );
    for (const g of [...k.parts.get(head)!.values()].flat())
      g.translate(3.4, 1.95, 0);
    tendon(
      head,
      gunmetal,
      [4, 5, s * 2, 0.83],
      [-3, 9, s * 4, 0.42],
      [-11, 14.296711, s * 8, 0.025],
    );
  }
  const wing = joint(chest, "wingR", -5, 6, 6);
  shell(
    wing,
    enamel,
    0,
    0,
    0,
    [
      [1, -3],
      [-8, 0],
      [-24, 12],
      [-13, 9],
      [-16, 15],
      [-6, 9],
      [-3, 12],
    ],
    3.2,
  );
  tendon(wing, edge, [1, 0, 1, 1.7], [-8, 5, 2, 0.94], [-24, 12, 1, 0.04]);
  const leg = joint(pelvis, "legR", -3, 1, 8),
    knee = joint(leg, "shinR", 16, -10, 5);
  tendon(leg, dark, [0, 0, -3, 4], [7, -3, 2, 3.7], [16, -10, 5, 2]);
  shell(
    leg,
    enamel,
    0,
    0,
    3,
    [
      [-2, 4],
      [10, 0],
      [17, -9],
      [11, -8],
      [0, -3],
    ],
    4,
  );
  shell(
    knee,
    gunmetal,
    0,
    0,
    0,
    [
      [-4, 2],
      [7, 4],
      [2, -2],
      [4, -3],
      [-2, -6],
    ],
    5,
  );
  tendon(
    knee,
    dark,
    [1, 0, 0, 2.5],
    [-5, -14, 1, 1.34],
    [-5, -18, 1, 1.97],
    [0, -26, 0, 1.12],
  );
  shell(
    knee,
    enamel,
    0,
    0,
    1,
    [
      [2, 0],
      [-3, -12],
      [-9, -21],
      [-7, -12],
      [-10, -13],
      [-4, -5],
    ],
    2.6,
  );

  shell(
    knee,
    gunmetal,
    0,
    0,
    2.3,
    [
      [-6, -12],
      [-3, -16],
      [-0.4, -21],
      [1.5, -25],
      [-3, -23],
      [-7, -17],
      [-10, -19],
    ],
    1.46,
  );
  tube(knee, brass, 0.44, [2, -2, 1], [-3, -16, 1], [1, -25, 1]);
  for (const i of [-1, 0, 1]) {
    const z = i * 2.96,
      t = i < 0 ? -1 : 1;
    tendon(knee, gunmetal, [0, -24, 0, 1.38], [t * 3, -26, z, 1.09]);
    shell(
      knee,
      edge,
      0,
      -26,
      z,
      [
        [0, 1.86],
        [t * 3.28, 1.5],
        [t * (i ? 5.7 : 7.9), -0.34],
        [t * (i ? 6 : 9), -2.816914],
        [t * 4.36, -1.65],
        [t * 2, -2.816914],
        [-t, -1],
      ],
      2.16,
      0,
      0.25,
    );
    // Align each beveled talon with the frozen sole plane in shin space.
    const claw = k.parts.get(knee)!.get(edge)!.at(-1)!;

    const vertices = claw.attributes.position;
    for (let j = 0; j < vertices.count; j++) {
      const tip = Math.max(0, t * vertices.getX(j) - 3);
      vertices.setZ(
        j,
        z + (vertices.getZ(j) - z) * Math.max(0.09, 1 - 0.185 * tip),
      );
    }
    claw.computeVertexNormals();
    claw.computeBoundingBox();
    claw.translate(0, -29.066914 - claw.boundingBox!.min.y, 0);
  }
  const arm = joint(chest, "armR", 3, 6, 11),
    blade = joint(arm, "scytheR", 31, 5, 4);
  tendon(
    arm,
    enamel,
    [-4, 0, -6, 3.6],
    [4, 3, 0, 3],
    [17, -1, 2, 1.82],
    [31, 5, 4, 2.7],
  );
  shell(
    arm,
    gunmetal,
    0,
    0,
    1,
    [
      [-5, 12],
      [6, 5],
      [16, 1],
      [8, -1],
      [1, 0],
    ],
    3,
  );
  for (let i = 0; i < 3; i++)
    shell(
      arm,
      edge,
      18 + i * 4,
      i * 1.68,
      3,
      [
        [0, 0],
        [2, 5],
        [3, 0],
      ],
      1.8,
    );
  const beforeClaws = new Set([...k.parts.get(chest)!.values()].flat());

  shell(
    arm,
    gunmetal,
    0,
    0,
    3,
    [
      [10, 3],
      [17, 1],
      [22, 3],
      [18, -2],
      [14, -4],
    ],
    2.7,
  );
  shell(
    arm,
    enamel,
    0,
    0,
    4,
    [
      [19, -1],
      [28, 6],
      [31, 10],
      [33, 4],
      [29, 2],
      [25, 2],
    ],
    3.5,
  );
  shell(
    arm,
    edge,
    0,
    0,
    5.8,
    [
      [23, 1],
      [30, 7],
      [29, 4],
    ],
    0.54,
  );
  // Secondary raptorial arms fold under the main pair.
  tendon(
    chest,
    dark,
    [-1, -7, 4, 2.3],
    [-6, -11, 12, 1.41],
    [-14, -3, 18, 1.81],
  );
  shell(
    chest,
    enamel,
    -14,
    -3,
    18,
    [
      [2, -2],
      [0, 5],
      [-7, -3],
      [-12, -12],
      [-13, -24],
      [-8, -13],
      [-5, -11],
      [-6, -9],
      [0, -3],
    ],
    3,
  );
  tendon(
    chest,
    plasma,
    [-14, -5, 19.61, 0.7],
    [-20, -12, 19.61, 0.57],
    [-22, -16, 19.61, 0.45],
    [-27, -27, 19.61, 0.03],
  );
  for (let i = 0; i < 3; i++)
    shell(
      chest,
      plasma,
      -18 - i * 2,
      -10 - i * 3,
      19.6,
      [
        [-1, 1],
        [2, -1],
        [-1, -1],
      ],
      0.5,
    );
  for (const g of [...k.parts.get(chest)!.values()].flat())
    if (!beforeClaws.has(g))
      g.rotateZ(-0.45).scale(0.80227, 1, 1).translate(-1, 5.4, 1.829);
  shell(
    blade,
    enamel,
    0,
    0,
    0,
    [
      [-4, 6],
      [4, 2],
      [9, -6],
      [10, -16],
      [7, -24],
      [-6, -35],
      [1, -21],
      [2, -12],
      [-3, -3],
    ],
    4,
    0,
    0.27,
  );
  tendon(
    blade,
    gunmetal,
    [-2, 3, 0, 2.15],
    [6, -7, 1, 3.1],
    [5, -20, 1, 2.34],
    [-5, -34, 0, 0.04],
  );
  tendon(
    blade,
    plasma,
    [-3, -3, 2.34, 0.97],
    [2, -12, 2.34, 0.88],
    [1, -21, 2.34, 0.79],
    [-6, -35, 2.34, 0.04],
  );
  for (let i = 0; i < 5; i++) {
    const x = i === 0 ? 0 : i === 4 ? 1 : 2;
    shell(
      blade,
      plasma,
      x,
      -8 - i * 3.5,
      2,
      [
        [0, 1],
        [-3, -1.9],
        [0.48, -1.43],
      ],
      1,
    );
    shell(
      blade,
      edge,
      i === 0 ? 6 : 8,
      -4 - i * 4,
      0,
      [
        [-2, 2],
        [4, 4],
        [0, -2],
      ],
      2,
    );
  }

  // Carry the serrated edge around the inner face for the far arm.
  for (const g of k.parts.get(blade)!.get(plasma)!.slice()) {
    const inner = g.clone().translate(-0.32, 0, -4.48);
    part(blade, plasma, inner, 0, 0, 0);
    g.rotateY(-0.086).translate(-0.23, 0, 0.36);
  }
  for (const g of [...k.parts.get(blade)!.values()].flat())
    g.rotateY(0.34).scale(0.8689, 1, 1);
  for (const g of [...k.parts.get(wing)!.values()].flat()) g.rotateY(0.54);
  for (const [right, parent] of [
    [wing, chest],
    [leg, pelvis],
    [arm, chest],
  ] as const)
    mirror(right, parent);
  for (const n of [head, chest]) reflect(n, n);
  function mirror(right: typeof root, parent: typeof root) {
    const [x, y, z] = right.getTranslation(),
      left = joint(parent, right.getName().slice(0, -1) + "L", x, y, -z);
    reflect(right, left);
    for (const child of right.listChildren()) mirror(child, left);
  }
  function reflect(right: typeof root, left: typeof root) {
    for (const [material, meshes] of k.parts.get(right)!)
      for (const source of meshes.slice()) {
        if (center.has(source)) continue;
        const g = source.clone().scale(1, 1, -1);
        for (const a of Object.values(g.attributes)) {
          for (let i = 0; i < a.count; i += 3)
            for (let j = 0; j < a.itemSize; j++) {
              const u = i * a.itemSize + j,
                v = u + a.itemSize;
              const tmp = a.array[u];
              a.array[u] = a.array[v];
              a.array[v] = tmp;
            }
        }
        part(left, material, g, 0, 0, 0);
      }
  }
}
