import * as T from "three";
import { fitEnvelope } from "./envelope";
import type { Kit } from "./geometry";
export function effect(k: Kit) {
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

  const fire = mat("solar", 0xffad19, 0.17, 0.8, "energy", 1);
  if (name === "container" || name === "pickup_orb") {
    const r = joint(root, "runes");

    const capsule = name === "container";
    brass.setBaseColorFactor([0.055, 0.094, 0.15, 1]).setRoughnessFactor(0.57);
    pink.setEmissiveFactor([0.63, 0.028, 0.81]);
    k.part(root, pink, new T.OctahedronGeometry(4), 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      shell(
        r,
        brass,
        0,
        0,
        0,
        [
          [4, -2],
          [6, -2],
          [7, 1],
          [5, 3],
          [4, 1],
        ],
        2,
        a,
      );
      shell(
        r,
        light,
        0,
        0,
        1.12,
        [
          [5, -1.8],
          [6, 0.8],
          [5, 2],
          [5.3, 0.8],
        ],
        0.36,
        a,
      );
    }
    if (capsule)
      for (const s of sides) {
        lathe(root, dark, 0, s * 4, 0, 5, 1.8, 5, 0, 0, 8);
        lathe(root, light, 0, s * 3, 0, 4.4, 0.45, 4.4, 0, 0, 8);
        lathe(root, brass, 0, s * 5, 0, 3.6, 0.8, 3.6, 0, 0, 8);
      }
  } else if (name === "ninpo_fire_dragon") {
    k.part(root, hot, new T.OctahedronGeometry(4), 0, 0, 0);
    for (const s of sides) {
      shell(
        root,
        fire,
        0,
        0,
        s * 2,
        [
          [8, 1],
          [6, 2],
          [4, 2],
          [1, 5],
          [-8, 7],
          [-4, 3],
          [-10, 1],
          [-5, 0],
          [-7, -5],
          [0, -2],
          [7, -1],
        ],
        2,
      );
      shell(
        root,
        hot,
        0,
        0,
        s * 2,
        [
          [0, -2],
          [8, -3],
          [4, -4],
          [-3, -4],
        ],
        1.7,
      );
      shell(
        root,
        dark,
        2,
        1,
        s * 3.2,
        [
          [-3, 2],
          [3, 0],
          [1, -1],
        ],
        0.6,
      );
      shell(
        root,
        light,
        2,
        1,
        s * 3.6,
        [
          [-1, 1],
          [2, 0],
          [1, -0.6],
        ],
        0.3,
      );
      for (let i = 0; i < 4; i++)
        lathe(root, steel, 4 + i, -1.37, s * 2, 0.04, 1.4, 0.43);
      tube(
        root,
        hot,
        0.32,
        [6, 1, s * 3],
        [3, -1, s * 5],
        [-3, 0, s * 6],
        [-11, 4, s * 4],
      );
    }
  } else if (name === "ninpo_vacuum") {
    shell(
      root,
      steel,
      0,
      0,
      0,
      [
        [-9, 14],
        [3, 10],
        [7, 2],
        [4, -7],
        [-7, -13],
        [2, -5],
        [4, 2],
        [1, 8],
      ],
      0.45,
    );
    for (let i = 0; i < 3; i++)
      tube(
        root,
        i ? light : steel,
        0.52 - i * 0.13,
        [-7, -13 + i, 0],
        [4 - i, -6, 0],
        [6 - i, 1, 0],
        [2 - i, 9, 0],
        [-9, 14 - i, 0],
      );
  } else {
    const wheel = name.endsWith("wheel"),
      wind = name.endsWith("windmill");
    if (!wheel)
      steel.setRoughnessFactor(0.57).setBaseColorFactor([0.32, 0.54, 0.73, 1]);
    k.part(
      root,
      wheel ? hot : dark,
      new T.TorusGeometry(wheel ? 9 : 2, wheel ? 1 : 0.77, 4, wheel ? 12 : 8),
      0,
      0,
      0,
    );
    ring(root, wheel ? fire : brass, 0, 0, 0.53, wheel ? 8 : 2, 0.25);
    const count = wheel ? 12 : wind ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count;
      shell(
        root,
        wheel ? hot : brass,
        0,
        0,
        0.34,
        wheel
          ? [
              [9, 0],
              [11, 3],
              [10, 7],
              [9, 4],
            ]
          : wind
            ? [
                [2, 0],
                [9, -2],
                [10, 2],
                [8, -1],
              ]
            : [
                [2, 0],
                [5, -1.5],
                [3, 0],
              ],
        0.19,
        a,
      );
      shell(
        root,
        wheel ? fire : steel,
        Math.cos(a) * (wheel ? 9 : 2),
        Math.sin(a) * (wheel ? 9 : 2),
        0,
        wheel
          ? [
              [0, 0],
              [3, 2],
              [3, 6],
              [1, 3],
              [-1, 2],
            ]
          : wind
            ? [
                [-0.4, -1],
                [7, -3],
                [9, 5],
                [6, 2],
                [0, 1],
              ]
            : [
                [-0.46, -1.45],
                [4, -2],
                [1, 1],
                [-0.43, 1.42],
              ],
        0.46,
        a,
      );
    }
  }
  fitEnvelope(k);
}
