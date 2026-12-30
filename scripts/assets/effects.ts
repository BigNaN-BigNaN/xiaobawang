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
    oval(root, pink, 0, 0, 0, 4, 4, 4);
    ring(r, brass, 0, 0, 0, 6, 0.44);
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6;
      shell(
        r,
        light,
        6 * Math.cos(a),
        6 * Math.sin(a),
        0.48,
        [
          [-0.7, 0.2],
          [0.74, 0.56],
          [0.38, -0.24],
          [-0.51, -0.49],
        ],
        0.2,
        a,
      );
    }
    if (name === "container")
      for (const s of sides) {
        lathe(root, dark, 0, s * 4, 0, 5.5, 1.5, 5, 0, 0, 8);
        ring(root, light, 0, s * 3, 0, 4.73, 0.27, half);
        lathe(root, brass, 0, s * 5, 0, 4, 0.65, 4, 0, 0, 8);
      }
  } else if (name === "ninpo_fire_dragon") {
    oval(root, hot, 0, 0, 0, 5, 4.6, 4);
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
      oval(root, dark, 2, 1, s * 3.21, 2, 0.84, 0.33, -0.36);
      oval(root, light, 2, 1, s * 3.56, 1, 0.32, 0.18, -0.36);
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
    ring(root, wheel ? hot : dark, 0, 0, 0, wheel ? 9 : 2, wheel ? 1 : 0.77);
    ring(root, wheel ? fire : brass, 0, 0, 0.53, wheel ? 8 : 2, 0.25);
    const count = wheel ? 12 : wind ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count;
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
}
