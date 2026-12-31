import { fitEnvelope } from "./envelope";
import type { Kit } from "./geometry";
export function enemy(k: Kit) {
  const {
    root,
    name,
    joint,
    mat,
    shell,
    sides,
    steel,
    dark,
    brass,
    armor,
    cloth,
    hot,
    pink,
    light,
    tendon,
  } = k;
  const alloy = mat("tempered", 0x596476, 0.8, 0.74),
    eye = mat("tracker", 0xff1428, 0.2, 0.35, "energy", 1);
  dark.setBaseColorFactor([0.011, 0.017, 0.031, 1]);
  steel.setBaseColorFactor([0.24, 0.34, 0.44, 1]).setRoughnessFactor(0.64);
  brass.setBaseColorFactor([0.19, 0.085, 0.044, 1]);
  armor.setBaseColorFactor([0.038, 0.052, 0.08, 1]).setRoughnessFactor(0.68);
  hot.setEmissiveFactor([1, 0.009, 0.018]);
  pink.setEmissiveFactor([1, 0.005, 0.024]);
  // Profiles run along +X. Offset the cheek plates to leave the optics exposed.

  if (name === "crawler" || name === "flyer") {
    alloy
      .setBaseColorFactor([0.15, 0.23, 0.32, 1])
      .setEmissiveFactor([0.024, 0.048, 0.069]);
    eye.setEmissiveFactor([1, 0.048, 0.022]);
  }
  if (name === "crawler") {
    steel.setEmissiveFactor([0.085, 0.16, 0.21]);
    shell(
      root,
      dark,
      0,
      0,
      0,
      [
        [-9, 2],
        [-4, 4],
        [4, 2],
        [9, 0],
        [6, -3],
        [0, -2],
        [-5, -1],
      ],
      7,
    );
    shell(
      root,
      hot,
      7,
      0,
      0,
      [
        [-2, 1],
        [2.5, 0.5],
        [1, -1.5],
        [-2, -1],
      ],
      8.8,
    );
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const x = -7 + i * 4.5,
          y = 3.6 - i * 0.7;
        shell(
          root,
          alloy,
          x,
          y,
          s * 3.2,
          [
            [-3, 1],
            [1, 0.7],
            [3, -1],
            [-1, -2.5],
            [-3, -1],
          ],
          2,
          0,
          0.32,
        );
        shell(
          root,
          steel,
          x,
          y,
          s * 4.37,
          [
            [-3, 1],
            [1, 0.7],
            [2, -0.3],
            [-2, -0.1],
          ],
          0.36,
          0,
          0.12,
        );
      }
      shell(
        root,
        eye,
        6,
        0,
        4.65 * s,
        [
          [-2, 1],
          [3, 0.6],
          [1, -1.5],
          [-2, -1],
        ],
        0.54,
      );
      shell(
        root,
        alloy,
        6,
        -2,
        2 * s,
        [
          [-2, 0],
          [2, 0.2],
          [3, -3],
          [1, -1.6],
        ],
        1.6,
      );
      for (const t of sides) {
        const key = s + "_" + t,
          f = joint(root, "foot" + key, 4 * t, 0, 4 * s),
          p = joint(f, "piston" + key, 6 * t, 2, 2 * s);
        // Separate far and near claws in the side projection without moving the pistons.
        const reach = s > 0 ? 5 : -3,
          bend = s > 0 ? 3 : -1;
        shell(
          f,
          dark,
          0,
          0,
          s,
          [
            [0, 1],
            [6 * t, 3.6],
            [7 * t, 0.3],
            [5 * t, 0.7],
            [0, -2],
          ],
          3,
        );
        tendon(
          f,
          brass,
          [0, 0, 0, 0.62],
          [3 * t, 2, s, 0.56],
          [6 * t, 2, 2 * s, 0.41],
        );
        shell(
          f,
          steel,
          0,
          0,
          s * 2.55,
          [
            [0, 1],
            [6 * t, 3.5],
            [5 * t, 2],
            [t, 0],
          ],
          0.54,
        );
        shell(
          p,
          alloy,
          0,
          0,
          0,
          [
            [-2 * t, 0],
            [0, 1.8],
            [1.4 * t, 1],
            [t * (bend + 1.3), -5],
            [bend * t, -7],
            [(bend - 1.3) * t, -5],
          ],
          3,
          0,
          0.27,
        );
        shell(
          p,
          dark,
          0,
          0,
          0,
          [
            [(bend - 1.4) * t, -4],
            [(bend + 1.4) * t, -5],
            [reach * t, -12],
            [(reach - 1.5) * t, -10],
          ],
          2.5,
        );
        shell(
          p,
          steel,
          0,
          0,
          1.46,
          [
            [bend * t, -4],
            [(bend + 1.1) * t, -5],
            [reach * t, -12],
            [(reach - 0.9) * t, -10],
          ],
          0.44,
        );
        shell(
          p,
          steel,
          0,
          0,
          1.63,
          [
            [0, 1],
            [1.3 * t, 0.5],
            [(bend + 1) * t, -5],
            [bend * t, -4],
          ],
          0.42,
        );
        k.lathe(p, eye, 0, 0, 1.86, 0.74, 0.26, 0.65, 0, k.half, 6);
      }
    }
  } else if (name === "flyer") {
    const fin = mat("titanium", 0x91b5c9, 0.76, 0.64).setEmissiveFactor([
      0.079, 0.15, 0.2,
    ]);
    shell(
      root,
      dark,
      0,
      0,
      0,
      [
        [-6, 3],
        [1, 3],
        [5, 1],
        [4, -2],
        [2, -3.4],
        [-3, -2],
      ],
      6,
    );
    shell(
      root,
      eye,
      0,
      0,
      0,
      [
        [0, 1],
        [5.3, 0.9],
        [4, -1.5],
        [2, -1.9],
      ],
      7.6,
    );
    k.lathe(root, alloy, -1, -2.8, 0, 2, 1.5, 2.7, 0, 0, 8);
    k.ring(root, light, -1, -3.65, 0, 1.9, 0.48, k.half);
    k.lathe(root, light, -1, -4.2, 0, 0.6, 1.45, 1.4, 0, 0, 8);
    for (const s of sides) {
      shell(
        root,
        alloy,
        0,
        0,
        s * 3,
        [
          [-6, 4],
          [0, 4],
          [5, 1.2],
          [0, 0.6],
          [-2, -1],
        ],
        1.3,
        0,
        0.24,
      );
      shell(
        root,
        fin,
        0,
        0,
        s * 3.8,
        [
          [-5, 4],
          [0.2, 4],
          [5, 1.2],
          [0, 2.4],
        ],
        0.44,
      );
      shell(
        root,
        alloy,
        0,
        0,
        s * 3.3,
        [
          [0, -0.6],
          [4, -2],
          [3, -4],
          [2, -2.6],
          [0, -2],
        ],
        0.9,
      );
      const w = joint(root, s > 0 ? "wingR" : "wingL", -1, 1, s * 2);

      // Wing-mounted sensor pods stay legible when the bridge hides the fuselage.
      shell(
        w,
        alloy,
        0,
        0,
        s * 9.5,
        [
          [-6, 2],
          [-2, 2.8],
          [3, 1],
          [4, -0.4],
          [2, -2],
          [-3, -1],
        ],
        2.8,
      );
      shell(
        w,
        fin,
        0,
        0,
        s * 10.7,
        [
          [-6, 2],
          [-2, 3],
          [3, 1],
          [1, 0.5],
        ],
        0.5,
      );
      shell(
        w,
        eye,
        0,
        0,
        s * 10.75,
        [
          [-2, 0.7],
          [4, 0.5],
          [3, -1.4],
          [0, -1.8],
        ],
        0.5,
      );
      shell(
        w,
        light,
        0,
        0,
        s * 10,
        [
          [-4, -0.6],
          [-1, -1],
          [-3, -2.7],
        ],
        1.2,
      );
      shell(
        w,
        dark,
        -3,
        1,
        s * 4,
        [
          [-4, 1],
          [2, 1],
          [3, -1],
          [-2, -1],
        ],
        8,
      );
      shell(
        w,
        alloy,
        0,
        0,
        s * 8,
        [
          [-9, 5],
          [-4, 3],
          [-1, 0],
          [-4, -1],
          [-7, 0],
        ],
        6,
      );
      shell(
        w,
        fin,
        0,
        0,
        s * 10.7,
        [
          [-9, 5],
          [-4, 3],
          [-1, 0],
          [-6, 1.6],
        ],
        0.6,
      );
      shell(
        w,
        light,
        0,
        0,
        s * 10,
        [
          [-8, 0.6],
          [-4, -0.2],
          [-7, -1.5],
        ],
        1,
      );
    }
  } else {
    const heavy = name === "gunner",
      hip = joint(root, "pelvis", 0, -1),
      body = joint(hip, "torso"),
      head = joint(body, "head", 0.32, 13.25);
    joint(root, "contactShadow", 0, -18.2, 5.8);
    shell(
      hip,
      cloth,
      0,
      0,
      0,
      [
        [-2, 2],
        [2, 2],
        [2, -1],
        [0, -2],
        [-2, -1],
      ],
      5,
    );
    shell(
      body,
      cloth,
      0,
      0,
      0,
      [
        [-2, 0],
        [-3, 8],
        [-1, 12],
        [1, 12],
        [3, 7],
        [2, 0],
      ],
      5,
    );
    shell(
      body,
      armor,
      0,
      0,
      0,
      [
        [-3, 10],
        [2, 9],
        [4, 7],
        [2, 4],
        [-2, 5],
      ],
      7,
    );
    shell(
      body,
      dark,
      0,
      0,
      0,
      [
        [-5, 10],
        [-2, 8],
        [-2, 3],
        [-4, 4],
      ],
      4,
    );
    shell(
      head,
      dark,
      0,
      0,
      0,
      [
        [-2, 2],
        [2, 1],
        [2.6, -1],
        [1, -2.6],
        [-2, -1],
      ],
      4,
    );
    shell(
      head,
      armor,
      0,
      0,
      0,
      [
        [-3, 1],
        [-1, 2.63],
        [1.4, 2.5],
        [3, 0.5],
        [0, 0.8],
        [-2, 0],
      ],
      4.6,
    );
    shell(
      head,
      heavy ? hot : pink,
      0,
      0,
      0,
      [
        [-0.7, 0.8],
        [2.9, 0.3],
        [2.2, -0.55],
        [0.6, -0.2],
      ],
      4.7,
    );
    let right = body;
    for (const s of sides) {
      const id = s > 0 ? "R" : "L",
        a = joint(body, "arm" + id, 0, 8, 4.36 * s),
        f = joint(a, "forearm" + id, 0, -6),
        l = joint(hip, "leg" + id, 0, 0, 1.57 * s),
        h = joint(l, "shin" + id, 0, -8);
      const cap = joint(a, "shoulder" + id),
        w = joint(f, "wrist" + id, 0, -5.72),
        boot = joint(h, "ankle" + id, 0, -8);
      shell(
        head,
        steel,
        0,
        0,
        2.3 * s,
        [
          [-2, 0.6],
          [0, -0.6],
          [2, -1],
          [1, -1.8],
          [-1, -1.4],
        ],
        0.32,
      );
      if (s === 1) right = f;
      if (s === 1)
        for (let i = 0; i < 3; i++)
          shell(
            body,
            dark,
            0,
            4 - i * 1.36,
            0,
            [
              [-2, 1],
              [2, 0.8],
              [2.7, -0.6],
              [0, -0.9],
              [-2, 0],
            ],
            6,
          );
      shell(
        a,
        cloth,
        0,
        0,
        0,
        [
          [-1.6, 0],
          [1.5, 0],
          [1, -6],
          [-1, -6],
        ],
        2.2,
      );
      shell(
        cap,
        armor,
        0,
        0,
        0,
        [
          [-3, 1],
          [-1, 2.3],
          [1.7, 1.6],
          [2.2, -1],
          [-1, -2.4],
        ],
        3.8,
      );
      shell(
        cap,
        hot,
        0,
        0,
        s * 2,
        [
          [-2, 0.7],
          [1, 0.3],
          [1, -0.25],
          [-1, 0],
        ],
        0.1,
      );
      shell(
        f,
        dark,
        0,
        0,
        0,
        [
          [-2, 0.6],
          [1, 0.2],
          [1.5, -2],
          [0.9, -6],
          [-1, -5],
        ],
        2.3,
      );
      shell(
        f,
        steel,
        0,
        0,
        1.2 * s,
        [
          [-2, 1],
          [0, -1.5],
          [-0.6, -5],
        ],
        0.35,
      );
      shell(
        w,
        cloth,
        0,
        0,
        0,
        [
          [-1, 0.6],
          [1, 0.6],
          [1, -1.6],
          [-0.7, -1.3],
        ],
        2,
      );
      shell(
        l,
        armor,
        0,
        0,
        0,
        [
          [-2, 0],
          [1, 0],
          [2, -3],
          [1, -8],
          [-1, -8],
        ],
        2.65,
      );
      shell(
        l,
        brass,
        0,
        0,
        1.4 * s,
        [
          [-1, -1],
          [1, -2],
          [0.6, -5],
        ],
        0.3,
      );
      shell(
        h,
        dark,
        0,
        0,
        0,
        [
          [-1, 1],
          [1, 1],
          [1, -8],
          [-1, -8],
          [-1.7, -3],
        ],
        2,
      );
      shell(
        h,
        armor,
        0,
        0,
        0,
        [
          [0, 0.5],
          [2, 1.3],
          [1.8, -1],
          [0.7, -7],
          [-0.4, -2],
        ],
        2.6,
      );
      shell(
        boot,
        dark,
        0,
        0,
        0,
        [
          [-1.4, 1],
          [1, 0.7],
          [3.5, -1],
          [3, -1.56],
          [-1.4, -1.56],
        ],
        2.5,
      );
    }
    const grip = joint(right, "swordPivot", 0, -6);
    if (heavy) {
      const gun = joint(body, "shoulderCannon", -1, 11, 4.9);
      shell(
        gun,
        dark,
        0,
        0,
        0,
        [
          [-5, 1],
          [0, 1.6],
          [5, 0.8],
          [5, -1],
          [1, -1],
          [0, -3],
          [-2, -1],
          [-5, -1],
        ],
        2.5,
      );
      shell(
        gun,
        steel,
        7,
        0,
        0,
        [
          [-4, 0.5],
          [4, 0.5],
          [4, -0.45],
          [-4, -0.45],
        ],
        1.2,
      );
      shell(
        gun,
        hot,
        10,
        0,
        0,
        [
          [-0.4, 0.9],
          [1, 0.7],
          [1, -0.7],
          [-0.4, -0.9],
        ],
        1.65,
      );
      shell(
        grip,
        armor,
        0,
        0,
        0,
        [
          [-1, 1],
          [6, 1],
          [8, 0],
          [3, -1],
          [1, -2],
        ],
        1.6,
      );
    } else {
      shell(
        grip,
        steel,
        0,
        0,
        0,
        [
          [-3, 0.4],
          [8, 0.5],
          [11, 2],
          [9, -0.1],
          [3, -0.8],
          [-3, -0.4],
        ],
        0.64,
      );
      shell(
        grip,
        hot,
        0,
        0,
        0,
        [
          [1, 0],
          [10, 1],
          [8, 0.1],
          [1, -0.5],
        ],
        0.85,
      );
      shell(
        grip,
        brass,
        0,
        0,
        0,
        [
          [-1, 2],
          [0, 1],
          [1, -2],
          [-0.6, -1],
        ],
        1.5,
      );
    }
  }
  fitEnvelope(k);
}
