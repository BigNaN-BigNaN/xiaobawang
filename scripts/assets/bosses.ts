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
  const enamel = mat("verdigris", 0x125044, 0.85, 1, "scarred");
  const gunmetal = mat("gunmetal", 0x344458, 0.93, 1),
    edge = mat("edge", 0x899dab, 0.97, 0.95),
    plasma = mat("plasmaCut", 0xff721c, 0.24, 0.6, "energy", 1);
  function bearing(node: typeof root, r: number) {
    lathe(node, gunmetal, 0, 0, 0, r, 8, r, 0, half, 16);
    for (const t of sides) {
      ring(node, edge, 0, 0, t * 4, r * 0.83, 0.44);
      ring(node, hot, 0, 0, t * 4.24, r * 0.57, 0.2);
      lathe(node, enamel, 0, 0, t * 4.43, r * 0.48, 0.71, r * 0.48, 0, half, 8);
      for (let i = 0; i < 6; i++)
        bolt(
          node,
          Math.cos((i * Math.PI) / 3) * r * 0.81,
          Math.sin((i * Math.PI) / 3) * r * 0.81,
          t * 4.34,
          0.39,
        );
    }
  }
  const pulse = mat("weakPulse", 0xff3311, 0.1, 1, "energy", 1);
  form(
    chest,
    dark,
    [
      [0, -15],
      [5, -13],
      [7, -7],
      [10, 1],
      [9, 6],
      [5, 9],
      [3, 14],
      [0, 15],
    ],
    0,
    0,
    0,
    0.86,
  );
  for (let i = 0; i < 6; i++) {
    const n = joint(chest, "abdomen" + i, -6 - i * 3, -6 - i * 1.83);
    oval(
      n,
      i % 2 ? dark : enamel,
      0,
      0,
      0,
      5.6 - i * 0.4,
      7 - i * 0.68,
      7 - i * 0.7,
      0.59,
    );
    ring(n, brass, 0, 0, 0, 6.64 - i * 0.69, 0.31, half);
  }
  ring(core, brass, 0, 0, 0, 5.23, 0.67);
  ring(core, hot, 0, 0, 0.54, 4.31, 0.34);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    bolt(core, 5.27 * Math.cos(a), 5.27 * Math.sin(a), 0.71, 0.44);
  }
  oval(core, pulse, 0, 0, 0, 4.04, 4.04, 4.6);
  shell(
    head,
    enamel,
    0,
    0,
    0,
    [
      [-7, 4],
      [3, 6],
      [8, 2],
      [4, -5],
      [1, -6],
      [-5, -1],
    ],
    8,
    0,
    0.71,
  );
  for (const s of sides) {
    oval(head, dark, 3, 1, s * 4, 5, 3, 2, -0.49);
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++)
        oval(
          head,
          hot,
          3 + i * 1.3,
          1 + j * 1.1 - i * 0.58,
          s * (6 - i * i * 0.16),
          0.65,
          0.56,
          0.6,
        );
    tube(head, brass, 0.37, [-1, 4, s * 3], [-4, 9, s * 5], [-12, 14, s * 8]);
    shell(
      head,
      steel,
      4,
      -3,
      s * 3,
      [
        [0, 1],
        [5, -2],
        [3, -6],
        [3, -3],
        [-1, -2],
      ],
      1.6,
    );
    k.tendon(
      head,
      gunmetal,
      [2, -1, s * 3, 1.66],
      [6, -3, s * 4.41, 1.38],
      [9, -6, s * 4, 0.84],
      [7, -10, s * 2, 0.03],
    );
    for (let i = 0; i < 3; i++)
      k.tendon(
        head,
        edge,
        [7 + i * 0.51, -4 - i, s * 4, 0.56],
        [6 - i * 0.35, -5 - i, s * 3, 0.02],
      );
    tube(
      head,
      hot,
      0.24,
      [-5, 4, s * 4.62],
      [2, 5, s * 4.71],
      [7, 2, s * 4.45],
    );
    k.tendon(
      head,
      edge,
      [3, -1, s * 5, 1.08],
      [7, -3, s * 5, 1.32],
      [11, -5, s * 5, 0.7],
      [9, -9, s * 5, 0.012],
    );
    oval(head, dark, 6.61, 1.13, s * 3, 1.54, 2.22, 2.02, -0.44);
    for (let i = 0; i < 3; i++)
      oval(
        head,
        hot,
        8.04,
        1.59 - i * 0.79,
        s * (3.59 - i * 0.44),
        0.44,
        0.51,
        0.54,
      );
    tube(chest, edge, 1.48, [0, 4, s * 5], [2, 7, s * 10]);
    tube(chest, gunmetal, 2.45, [-1, -6, s * 3], [-2, -7, s * 9]);
  }
  // Build one side in +Z. Reflect the vertex buffers and reverse winding for -Z.
  const id = "R"; // Right-hand coordinates below.

  for (const t of sides) {
    k.tendon(
      chest,
      enamel,
      [7, 5, t * 3, 2.72],
      [5, 3, t * 7, 2.22],
      [4, -5, t * 6, 0.91],
    );
    tube(
      chest,
      hot,
      0.29,
      [8, 3, t * 4.4],
      [7, 1, t * 7.12],
      [5, -4, t * 6.72],
    );
  }
  const wing = joint(chest, "wing" + id, -5, 6, 6);
  shell(
    wing,
    enamel,
    0,
    0,
    0,
    [
      [0, 0],
      [-6, 5],
      [-29, 10],
      [-18, 2],
      [-26, 1],
      [-7, -4],
    ],
    3.52,
    -0.13,
    0.49,
  );
  k.tendon(
    wing,
    gunmetal,
    [0, 0, 1, 2.47],
    [-9, 4.1, 1, 2.26],
    [-26, 11, 1, 0.16],
  );
  tube(wing, hot, 0.24, [0, 0, 3.6], [-9, 4.1, 3.31], [-25, 11, 1.82]);
  const leg = joint(pelvis, "leg" + id, -3, 1, 8),
    knee = joint(leg, "shin" + id, 16, -10, 5);
  tube(leg, dark, 2.62, [0, 0, 0], [16, -10, 5]);
  tube(leg, steel, 0.7, [0, -4, 0], [15, -13, 3]);
  shell(
    leg,
    enamel,
    0,
    0,
    2,
    [
      [0, 3],
      [11, -1],
      [17, -10],
      [8, -9],
      [0, -4],
    ],
    3,
  );
  oval(knee, dark, 0, 0, 0, 4, 4, 4);
  bolt(knee, 0, 0, 4, 2.4);
  tube(knee, steel, 1.23, [0, 0, 0], [-6, -17, 0], [1, -26, 0]);
  tube(knee, brass, 0.66, [3, -1, 0], [-3, -17, 0]);
  shell(
    knee,
    enamel,
    0,
    0,
    0,
    [
      [1, 0],
      [-8, -12],
      [-6, -21],
      [-2, -13],
    ],
    3,
  );
  for (const t of sides) {
    k.tendon(
      knee,
      gunmetal,
      [1, -1, t * 1.6, 1.69],
      [-4, -9, t * 1.5, 2.65],
      [-6, -18, t * 1.3, 0.62],
    );
    tube(
      knee,
      hot,
      0.22,
      [0.4, -4, t * 3.4],
      [-4, -9, t * 4.2],
      [-6, -16, t * 2.61],
    );
  }
  bearing(knee, 4.33);
  tube(knee, gunmetal, 1.42, [3, -2, 1], [-1.6, -12, 1]);
  tube(knee, edge, 0.86, [-1.6, -12, 1], [-4, -18, 1]);
  lathe(knee, gunmetal, 0, -24, 0, 3.36, 5.65, 3.36, 0, half);
  ring(knee, hot, 0, -24, 2.9, 2.06, 0.32);
  bolt(knee, 0, -24, 3, 1.42);
  for (const i of [-1, 0, 1]) {
    const reach = i === 0 ? 9.2 : 6.41,
      z = i * 2.96;
    tube(knee, edge, 1.12, [0, -24, 0], [i === -1 ? -3 : 2, -26, z]);
    const t = i === -1 ? -1 : 1;
    shell(
      knee,
      edge,
      0,
      -26,
      z,
      [
        [0, 1.86],
        [t * 3.28, 1.5],
        [t * reach, -1.28],
        [t * reach, -2.816914],
        [t * 2, -2.816914],
        [-t, -1],
      ],
      2.16,
      0,
      0.25,
    );
    shell(
      knee,
      enamel,
      0,
      -26,
      z,
      [
        [0, 2],
        [t * 3.26, 1.73],
        [t * (reach - 0.9), -0.72],
        [t * 4, -0.62],
        [0, 0.22],
      ],
      2.33,
      0,
      0.23,
    );
    bolt(knee, 2 * t, -25.64, z + 1.38, 0.7);
    tube(
      knee,
      plasma,
      0.17,
      [t * (reach - 0.36), -27.12, z + 1.32],
      [t * 3.5, -26.16, z + 1.32],
    );
  }
  const arm = joint(chest, "arm" + id, 3, 6, 11),
    blade = joint(arm, "scythe" + id, 31, 5, 4);
  ring(arm, brass, 0, 0, 4.2, 3.13, 0.51);
  bolt(arm, 0, 0, 5, 1.87);
  bearing(arm, 5.26);
  bearing(blade, 4.28);
  oval(arm, enamel, 0, 0, 0, 5, 5, 5);
  tube(arm, dark, 2.22, [0, 0, 0], [31, 5, 4]);
  tube(arm, steel, 0.87, [0, -3, 0], [31, 2, 4]);
  shell(
    arm,
    enamel,
    0,
    0,
    2,
    [
      [0, 3],
      [13, 6],
      [19, 5],
      [5, -1],
    ],
    3,
  );
  for (const g of k.parts.get(arm)!.get(enamel)!.slice(-1))
    g.scale(1.48, 1, 1).rotateY(-0.12);
  tube(arm, brass, 0.39, [3, 3, 3], [13, 4, 5.4], [28, 5, 6.3]);
  for (let i = 0; i < 3; i++)
    bolt(arm, 9 + 4 * i, 2 + i * 0.79, 4.75 + i * 0.48, 0.66);
  tube(knee, dark, 1.16, [0, 0, 0], [-5, -16, 0], [0, -25, 0]);
  oval(knee, enamel, -5, -17, 0, 2.53, 2.47, 2.47);
  bolt(knee, -5, -17, 2.48, 1.55);
  oval(blade, dark, 0, 0, 0, 4, 4, 4);
  ring(blade, brass, 0, 0, 3.7, 2.54, 0.51);
  shell(
    blade,
    edge,
    0,
    0,
    0,
    [
      [0, 4],
      [6, 1],
      [9.721, -11],
      [7, -23],
      [-6, -35],
      [1, -21],
      [2, -12],
      [-3, -4],
    ],
    4.12,
    0,
    0.36,
  );
  tube(
    blade,
    plasma,
    0.61,
    [-3, -4, 2.51],
    [2, -12, 2.51],
    [1, -21, 2.51],
    [-6, -35, 2.51],
  );
  k.tendon(
    blade,
    gunmetal,
    [2, 0, 1, 3.12],
    [6, -9, 1, 3.16],
    [5, -20, 1, 2.48],
    [-4, -32, 1, 0.06],
  );
  tube(
    blade,
    hot,
    0.28,
    [3, -3, 4],
    [6, -10, 4.13],
    [5, -20, 3.53],
    [0, -27, 2.28],
  );
  for (let j = 0; j < 3; j++) bolt(blade, 5, -5 - j * 6, 4.1, 0.67);
  for (let i = 0; i < 4; i++)
    shell(
      blade,
      enamel,
      5,
      -3 - i * 4,
      3.25,
      [
        [0, 0],
        [3, -1],
        [0, -5],
        [-1.3, -2],
      ],
      0.45,
    );

  for (let i = 0; i < 4; i++)
    shell(
      blade,
      edge,
      1,
      -9 - i * 3,
      0,
      [
        [1, 1],
        [-2.6, -1.71],
        [1, -1.32],
      ],
      2.52,
    );
  for (let i = 0; i < 4; i++) {
    const y = -6 - i * 4;
    tube(
      blade,
      hot,
      0.27,
      [i < 2 ? 8 : 9, y, 1.8],
      [i < 2 ? 9 : 9.6, y, -0.1],
      [i < 2 ? 8 : 9, y, -1.8],
    );
  }
  for (const g of [...k.parts.get(blade)!.values()].flat()) g.rotateY(0.34);
  for (const g of [...k.parts.get(wing)!.values()].flat()) g.rotateY(0.54);
  for (const [right, parent] of [
    [wing, chest],
    [leg, pelvis],
    [arm, chest],
  ] as const)
    mirror(right, parent);
  function mirror(right: typeof root, parent: typeof root) {
    const [x, y, z] = right.getTranslation(),
      left = joint(parent, right.getName().slice(0, -1) + "L", x, y, -z);
    for (const [material, meshes] of k.parts.get(right)!)
      for (const source of meshes) {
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
    for (const child of right.listChildren()) mirror(child, left);
  }
}
