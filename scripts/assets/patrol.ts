import { fitEnvelope } from "./envelope";
import type { Kit } from "./geometry";
import { blacken, sculpt } from "./diver";
export function patrol(k: Kit) {
  const {
    root,
    joint,
    steel,
    dark,
    brass,
    light,
    hot,
    ring,
    lathe,
    oval,
    form,
    shell,
    tube,
    half,
    cloth,
    name,
    mat,
  } = k;
  blacken(k);
  const jet = name === "jet_trooper",
    coat = mat("ceramic", jet ? 0x3d3944 : 0x252938, 0.43, 1, "lacquer"),
    glow = jet ? light : hot;
  const loft = sculpt(k);
  if (name === "turret") {
    form(root, dark, [
      [0, 0],
      [9, 0],
      [9, 1],
      [7, 2],
      [6, 4],
      [0, 4],
    ]);
    ring(root, brass, 0, 3, 0, 6, 0.6, half);
    const yaw = joint(root, "yaw", 0, 4),
      gun = joint(yaw, "barrel", 0, 5);
    loft(yaw, coat, [
      [0, 0, 6, 6],
      [3, -1, 7, 7],
      [7, -2, 6, 6],
      [10, -2, 4, 4],
      [11, -2, 0, 0],
    ]);
    form(
      gun,
      steel,
      [
        [0, 2],
        [3, 2],
        [3, 7],
        [2, 8],
        [2, 12],
        [3, 13],
        [3, 15],
        [0, 15],
      ],
      0,
      0,
      0,
      1,
      -half,
    );
    for (let i = 0; i < 4; i++)
      lathe(gun, dark, 8 + i, 0, 0, 2.4, 0.55, 2.4, half);
    lathe(joint(gun, "muzzle", 15, 0), hot, 0.2, 0, 0, 2, 0.5, 2, half);
    oval(gun, hot, 4, 4, 0, 1.4, 1, 1.8);
    for (const s of k.sides) {
      shell(
        gun,
        dark,
        0,
        0,
        s * 6,
        [
          [-7, 1],
          [-4, 4],
          [3, 4],
          [6, 0],
          [3, -4],
          [-5, -3],
        ],
        2,
      );
      ring(gun, brass, 0, 0, s * 7, 3, 0.4);
      lathe(gun, light, 0, 0, s * 7, 1, 1, 1, 0, half);
    }
    for (const s of k.sides) {
      shell(
        yaw,
        coat,
        -2,
        6,
        6.8 * s,
        [
          [-6, 4],
          [3, 3],
          [7, -2],
          [-2, -3],
          [-5, -1],
        ],
        1,
      );
      shell(
        yaw,
        light,
        0,
        6,
        7.5 * s,
        [
          [-4, 1],
          [3, 0],
          [1, -1],
          [-3, 0],
        ],
        0.3,
      );
      shell(
        gun,
        dark,
        10,
        0,
        2 * s,
        [
          [-4, 3],
          [4, 3],
          [5, 1],
          [-2, 1],
        ],
        1,
      );
    }
    fitEnvelope(k);
    return;
  }
  const b = joint(root, "pelvis", 0, -1),
    body = joint(b, "torso", 0, 2),
    head = joint(body, "head", 2, 10);
  loft(b, dark, [
    [-2, 0, 0, 0],
    [-1, 0, 2, 3],
    [1, 0, 2, 3],
    [3, 0, 1, 2],
  ]);
  loft(body, cloth, [
    [-1, 0, 2, 3],
    [3, 0, 2, 3],
    [6, 1, 3, 4],
    [8, 1, 2, 3],
    [9, 2, 1, 1],
  ]);
  loft(body, coat, [
    [3, 1, 2, 3],
    [5, 1, 3.3, 4],
    [7, 1, 3, 4.6],
    [8, 1, 2, 3],
  ]);
  form(
    body,
    brass,
    [
      [2, -0.3],
      [2.4, 0],
      [2.4, 0.7],
      [2, 1],
    ],
    0,
    0,
    0,
    1.4,
  );
  loft(head, dark, [
    [-2, 1, 0, 0],
    [-1, 0, 2, 1.8],
    [1, 0, 2.5, 2],
    [2, 0, 2, 1.8],
    [3, 0, 0, 0],
  ]);
  loft(head, coat, [
    [1, 0, 2.7, 2.2],
    [2, -0.4, 2.4, 2],
    [3, -0.7, 1.5, 1.5],
    [3.4, -1, 0, 0],
  ]);
  oval(head, glow, 1.85, 0.6, 0, 0.9, 0.36, 1.7, -0.18);
  if (!jet) {
    shell(
      head,
      coat,
      0,
      0,
      0,
      [
        [-1, -1],
        [-5, 0],
        [-8, 2],
        [-13, 1],
        [-8, 0.6],
        [-4, -2],
      ],
      0.42,
    );
  }
  for (const s of k.sides) {
    const id = s > 0 ? "R" : "L",
      a = joint(body, "arm" + id, 1, 6, 4 * s),
      f = joint(a, "forearm" + id, -1, -5, 0),
      leg = joint(b, "leg" + id, 0, 0, 1.65 * s),
      shin = joint(leg, "shin" + id, 2 + s * 3, -7);
    loft(a, cloth, [
      [-6, -1, 0, 0],
      [-5, -1, 1.1, 1],
      [-2, 0, 1.5, 1.5],
      [1, 0, 1, 1],
    ]);
    loft(a, coat, [
      [-2, 0, 1.8, 1.7],
      [0, 0, 2, 2.2],
      [1, -0.5, 2, 2],
      [2, -1, 0, 0],
    ]);
    loft(f, dark, [
      [-5, 4, 0, 0],
      [-4, 3, 1.3, 1],
      [-2, 1, 1.7, 1.3],
      [0, 0, 1, 1],
      [1, 0, 0, 0],
    ]);
    shell(
      f,
      brass,
      0,
      0,
      1.15 * s,
      [
        [-1, 0],
        [2, -1],
        [4, -4],
        [1, -3],
      ],
      0.4,
    );
    loft(leg, cloth, [
      [-8, 2 + s * 3, 1, 1],
      [-6, 2 + s * 3, 1.5, 1.3],
      [-3, 1 + s * 1.5, 2, 1.8],
      [0, 0, 1.6, 1.5],
      [1, 0, 0, 0],
    ]);
    loft(shin, dark, [
      [-8, -2, 3, 1.3],
      [-7, -2, 3, 1.4],
      [-6, -3, 1, 1],
      [-3, -2, 1.5, 1.3],
      [0, 0, 1.3, 1.2],
      [1, 0, 0, 0],
    ]);
    shell(
      shin,
      coat,
      0,
      0,
      s * 1.12,
      [
        [1, 1],
        [1, -2],
        [-2, -6],
        [-3, -3],
        [-1, 0],
      ],
      0.8,
    );
    shell(
      head,
      coat,
      0,
      0,
      1.65 * s,
      [
        [-2, 1],
        [-1, 2],
        [2.7, 1],
        [1, -1.6],
        [-1, -1],
      ],
      0.8,
    );
    shell(
      head,
      glow,
      0,
      0,
      2.15 * s,
      [
        [-0.8, 1],
        [2.6, 0.65],
        [1, 0.12],
      ],
      0.22,
    );
    shell(
      a,
      coat,
      0,
      0,
      1.6 * s,
      [
        [jet ? -3.7 : -2.6, 2],
        [1, 1],
        [1.85, -1],
        [-0.6, -2.4],
        [-2, -1],
      ],
      1.2,
    );
    shell(
      leg,
      coat,
      0,
      -2,
      s * 1.45,
      [
        [-2, 2],
        [1, 1],
        [2 + s * 2, -4],
        [s * 2, -3],
      ],
      0.54,
    );
    if (jet)
      for (let i = 0; i < 3; i++)
        shell(
          a,
          glow,
          -1 + i * 0.62,
          0,
          2.23 * s,
          [
            [-0.3, 0.45],
            [0.1, 0.45],
            [0.38, -0.4],
          ],
          0.12,
        );
    tube(a, dark, 0.18, [-1.5, -1, 1.45 * s], [1, -1, 1.45 * s]);
    tube(shin, brass, 0.14, [-1, -1, 1.52 * s], [-2, -3, 1.52 * s]);
    oval(f, dark, 3, -4, 0, 1.2, 1.3, 1);
    tube(head, steel, 0.18, [-1, 1, 2 * s], [1, 1, 1.8 * s], [2.3, 0.9, s]);
    if (jet) {
      const pack = joint(body, "pack" + id, -3, 4, s * 2);
      form(pack, dark, [
        [2, -5],
        [1.5, -3],
        [2, 0],
        [2, 4],
        [1, 6],
        [0, 6],
      ]);
      ring(pack, brass, 0, 3, 0, 2, 0.3, half);
      form(pack, light, [
        [0, -10],
        [1.3, -6],
        [1.8, -5],
      ]);
      shell(
        pack,
        coat,
        0,
        0,
        s * 1.7,
        [
          [-1, 1],
          [-5, 7],
          [-4, -2],
          [1, -3],
        ],
        0.65,
      );
    }
    if (s > 0) {
      const w = joint(f, "weapon", 3, -4);
      shell(
        w,
        steel,
        0,
        0,
        0,
        [
          [0, -0.6],
          [8, 2.6],
          [13, 6.5],
          [7, 3.5],
          [0, 0.6],
        ],
        0.4,
      );
      tube(w, brass, 0.36, [0, -2, 0], [0, 2, 0]);
      tube(w, dark, 0.45, [-3, -0.6, 0], [0, 0, 0]);
    }
  }
  fitEnvelope(k);
}
