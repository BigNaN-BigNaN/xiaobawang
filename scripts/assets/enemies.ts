import * as T from "three";
import { rig } from "./hero";
import type { Kit } from "./geometry";
export function enemy(k: Kit) {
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

  const bronze = mat("tempered", 0x977045, 0.89, 0.89),
    red = mat("tracker", 0xff1724, 0.18, 0.8, "energy", 1);
  if (name === "crawler") {
    shell(
      root,
      dark,
      7,
      1,
      0,
      [
        [-1, 2],
        [1.6, 1.6],
        [2.2, 0.2],
        [1, -2],
        [-1, -2],
      ],
      6.9,
      0,
      0.26,
    );
    for (const s of sides) {
      oval(root, dark, 8.79, 1.48, s * 1.86, 0.86, 1.39, 1.47);
      oval(root, red, 9.31, 1.51, s * 1.86, 0.59, 0.81, 0.83);
      oval(root, red, 7.96, 1.48, s * 3.74, 0.7, 0.61, 0.31);
      tube(
        root,
        bronze,
        0.23,
        [5, 2, s * 3.62],
        [8, 2.7, s * 3.7],
        [9.5, 2.42, s * 2],
      );
      for (let j = 0; j < 4; j++)
        tube(
          root,
          bronze,
          0.2,
          [-6 + j * 2, 1.5, s * 4.5],
          [-5 + j * 2, -1.23, s * 4.4],
        );
    }
    oval(root, dark, 0, 0, 0, 8, 4, 5);
    for (let i = -2; i <= 2; i++)
      oval(
        root,
        i % 2 ? dark : bronze,
        i * 2.81,
        1.5,
        0,
        2.43,
        3.17 - 0.31 * Math.abs(i),
        5.32 - 0.42 * Math.abs(i),
        -0.16 * i,
      );
    for (const s of sides) {
      oval(root, dark, 6, 0.4, s * 3, 2.4, 2.4, 1.65);
      ring(root, steel, 6, 0.4, s * 4.43, 1.19, 0.19);
      oval(root, hot, 6, 0.4, s * 4.5, 1, 1, 0.51);
      for (const t of sides) {
        const key = s + "_" + t,
          l = joint(root, "foot" + key, t * 4, 0, s * 4),
          p = joint(l, "piston" + key, t * 6, 2, s * 2);
        tube(l, steel, 0.72, [0, 0, 0], [t * 6, 2, s * 2]);
        tube(l, brass, 0.32, [0, -1.2, 0], [t * 6, 0.8, s * 2]);
        tube(l, dark, 1.13, [0, 0, 0], [t * 3.52, 1.18, s * 1.18]);
        tube(p, dark, 0.86, [0, 0, s], [t, -5, s]);
        ring(p, bronze, 0, 0, s * 1.32, 1.13, 0.28);
        tube(p, bronze, 0.39, [t, -1.1, s], [t * 2.61, -7.6, s]);
        oval(p, dark, 0, 0, 0, 1.63, 1.63, 1.62);
        bolt(p, 0, 0, s * 1.55, 1);
        shell(
          p,
          bronze,
          0,
          0,
          0,
          [
            [-t, 0],
            [t * 1.65, 0.5],
            [t * 3, -5],
            [t * 2, -8],
            [0, -4],
          ],
          1.5,
        );
        for (let j = 0; j < 3; j++)
          tube(
            p,
            dark,
            0.17,
            [t * (0.16 + j * 0.29), -1.67 - j * 0.92, s * 0.94],
            [t * (1.94 + j * 0.23), -2.28 - j * 0.92, s * 0.94],
          );
        bolt(p, 1.93 * t, -5.2, s, 0.42);
        tube(p, bronze, 0.36, [2 * t, -6, 0], [t * 3.5, -10, s]);
        tube(p, steel, 0.48, [0, 0, s], [t, -6, s], [t * 3, -11, s]);
        shell(
          p,
          dark,
          3 * t,
          -10,
          s,
          [
            [-t, 1],
            [t, 1],
            [2 * t, -2],
            [-t, -1],
          ],
          1,
        );
      }
    }
  } else if (name === "flyer") {
    const titanium = mat("titanium", 0x73859a, 0.91, 0.85);
    shell(
      root,
      dark,
      0,
      0,
      0,
      [
        [-5, 1],
        [-1, 3],
        [2, 2.33],
        [4, 0.73],
        [3, -1.41],
        [1, -2.6],
        [-3, -1.72],
      ],
      4.7,
      0,
      0.58,
    );
    form(
      root,
      dark,
      [
        [0, -4],
        [2.1, -4],
        [1.56, -3],
        [2.25, -1.66],
      ],
      -0.82,
    );
    ring(root, light, -0.82, -4, 0, 1.75, 0.2, half);
    oval(root, light, -0.82, -4.24, 0, 1.32, 0.74, 1.32);
    ring(root, light, -0.82, -3.51, 0, 1.94, 0.16, half);
    for (const s of sides) {
      shell(
        root,
        titanium,
        0,
        0,
        s * 2.61,
        [
          [-4, 1.42],
          [-1, 2.87],
          [2.5, 2.04],
          [4.34, 1.1],
          [1.74, 0.75],
          [0.61, -1.65],
          [-2.82, -0.86],
        ],
        0.83,
        0,
        0.17,
      );
      oval(root, dark, 3.73, 0.23, s * 1.66, 1.34, 1.57, 1.43);
      tube(
        root,
        bronze,
        0.21,
        [5.03, 1.18, s * 0.31],
        [4.86, 1.84, s * 2.15],
        [2.77, 1.54, s * 3.12],
      );
      tube(
        root,
        titanium,
        0.32,
        [-2.2, 2.85, s * 1.49],
        [0.4, 3.12, s * 1.59],
        [3.43, 2.12, s * 0.88],
        [4.56, 1.34, s * 0.21],
      );
      for (let i = 0; i < 3; i++)
        tube(
          root,
          dark,
          0.15,
          [-2 + i * 0.63, 1.66, s * 3.19],
          [-1.41 + i * 0.63, 0.37, s * 3.19],
        );
      oval(root, red, 4.53, 0.22, s * 1.91, 0.78, 0.92, 0.94, -0.22);
      for (let j = 0; j < 3; j++)
        oval(
          root,
          bronze,
          4.12,
          -1.61,
          s * (0.34 + j * 0.54),
          0.38,
          0.71,
          0.18,
          -0.33,
        );
      tube(
        root,
        titanium,
        0.38,
        [1, -1, s * 2.71],
        [3.13, -2.22, s * 2.64],
        [4.11, -2.7, s * 0.48],
      );
      const w = joint(root, s > 0 ? "wingR" : "wingL", -1, 1, s * 2);
      tube(w, dark, 0.77, [0, 0, 0], [-2, 1, s * 3], [-3, 2, s * 4]);
      const z = s * 6;
      for (const [r, m, t] of [
        [3.06, dark, 0.66],
        [2.49, bronze, 0.21],
        [2.18, light, 0.092],
      ] as const)
        ring(w, m, -3, 2, z, r, t, half);
      for (let j = 0; j < 7; j++) {
        const g = new T.ExtrudeGeometry(
          new T.Shape(
            [
              [0, 0],
              [2.36, 0],
              [2.1, 0.65],
              [0.37, 0.46],
            ].map(([x, y]) => new T.Vector2(x, y)),
          ),
          { depth: 0.14, bevelEnabled: false },
        );
        part(
          w,
          titanium,
          g.rotateX(1.28).rotateY((2 * Math.PI * j) / 7),
          -3,
          2,
          z,
        );
      }
      oval(w, bronze, -3, 2, z, 0.83, 0.74, 0.83);
      for (const t of sides) {
        shell(
          w,
          titanium,
          -3,
          2,
          z + t * 2.93,
          [
            [-3.76, 0.22],
            [-1.65, 0.93],
            [1.21, 0.94],
            [2.36, 0.11],
            [0.6, -0.54],
            [-2.24, -0.5],
          ],
          0.87,
          0,
          0.15,
        );
      }
      k.tendon(
        w,
        dark,
        [-4, 2, s * 9, 0.81],
        [-6, 3, s * 10, 0.6],
        [-9, 5, s * 11, 0.04],
      );
      tube(
        w,
        red,
        0.14,
        [-4, 2.7, s * 9],
        [-6, 3.49, s * 10],
        [-8, 4.62, s * 10.7],
      );
    }
  } else {
    const { body, head, grip } = rig(k),
      heavy = name === "gunner";
    form(head, dark, [
      [0, -2.48],
      [1.85, -2],
      [2.36, -0.41],
      [2.49, 1.2],
      [1.58, 2.4],
      [0, 2.58],
    ]);
    form(
      head,
      armor,
      [
        [2.64, 0.64],
        [2.7, 1.43],
        [2.13, 2.26],
        [1.2, 2.68],
        [0, 2.72],
      ],
      -0.21,
      0,
      0,
      1.04,
    );
    oval(head, heavy ? hot : pink, 1.76, 0.24, 0, 1.13, 0.47, 2.39, -0.15);
    for (const s of sides) {
      shell(
        head,
        armor,
        0,
        0,
        s * 2.18,
        [
          [-2, 1.28],
          [0.11, 0.71],
          [0.49, -0.59],
          [2.12, -1.39],
          [1, -2.16],
          [-1.61, -1.74],
        ],
        0.58,
      );
      bolt(head, -1, -0.2, s * 2.59, 0.74);
      for (let i = 0; i < 3; i++)
        tube(
          head,
          steel,
          0.09,
          [0.4 + i * 0.47, -1, s * 2.57],
          [0.29 + i * 0.47, -1.64, s * 2.57],
        );
      shell(
        body,
        dark,
        2.65,
        6.88,
        s * 1.74,
        [
          [-1, 2.35],
          [0.82, 1.84],
          [1.18, -0.67],
          [0.41, -1.63],
          [-1.22, -1.21],
        ],
        3.04,
      );
      for (let i = 0; i < 3; i++)
        tube(
          body,
          i === 0 ? hot : steel,
          0.12,
          [3.88 - i * 0.06, 7.65 - i * 0.51, s * 0.42],
          [3.84 - i * 0.06, 7.37 - i * 0.51, s * 2.91],
        );
      oval(body, dark, 0, 10, 0, 2.32, 0.79, 2.69);
      for (let i = 0; i < 4; i++)
        shell(
          body,
          dark,
          -1 + i * 1.21,
          4,
          s * 3.61,
          [
            [-0.51, 1],
            [0.46, 1],
            [0.46, -1.4],
            [0, -1.75],
            [-0.51, -1.48],
          ],
          1.06,
        );
      tube(
        body,
        steel,
        0.28,
        [-2, 2, s * 2.21],
        [-3, 6, s * 2.64],
        [-1, 9.86, s * 2.74],
        [2.38, 7, s * 3.53],
      );
    }
    const gun = heavy ? joint(body, "shoulderCannon", -1, 11, 4.9) : grip;
    shell(
      gun,
      armor,
      0,
      0,
      0,
      [
        [-5, 1],
        [-3, 1.62],
        [4, 1.11],
        [6, 0],
        [3, -1.13],
        [-4, -1.1],
      ],
      2.2,
    );
    for (const s of sides) {
      tube(
        gun,
        steel,
        0.13,
        [-3, 1, s * 1.23],
        [2, 0.74, s * 1.23],
        [4, 0.42, s * 1.23],
      );
      for (let i = 0; i < 4; i++)
        tube(
          gun,
          dark,
          0.17,
          [i - 2, 0.5, s * 1.23],
          [i - 2.36, -0.68, s * 1.23],
        );
    }
    for (const y of heavy ? [-0.83, 0.83] : [0]) {
      lathe(gun, dark, 7, y, 0, 0.78, 8, 0.62, half);
      for (const x of [6, 7, 10])
        lathe(gun, steel, x, y, 0, 0.91, 0.46, 0.91, half);
      lathe(gun, hot, 11, y, 0, 0.56, 0.3, 0.56, half);
    }
    if (heavy)
      shell(
        grip,
        hot,
        0,
        0,
        0,
        [
          [-1, 0.3],
          [9, 0.15],
          [7, -0.7],
          [0, -0.51],
        ],
        0.34,
      );
  }
}
