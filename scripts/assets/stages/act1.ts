import * as T from "three";
import type { Kit } from "../geometry";
export function stage(k: Kit) {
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

  if (name === "chamber" || name === "specimen") {
    const creature = joint(root, "specimenBody");
    if (name === "chamber") {
      creature.setScale([0.18, 0.18, 0.18]);
      const glass = mat("quartz", 0xa4edff, 0, 0.62, "glass")
        .setAlphaMode("BLEND")
        .setBaseColorFactor([0.42, 0.84, 1, 0.09]);
      const fluid = mat("serum", 0x2cfbb6, 0, 1, "glass")
        .setAlphaMode("BLEND")
        .setBaseColorFactor([0.04, 0.73, 0.49, 0.16])
        .setEmissiveFactor([0, 0.48, 0.41]);
      lathe(root, glass, 0, 0, 0, 3.52, 6.8, 3.52, 0, 0, 28);
      lathe(root, fluid, 0, -0.14, 0, 3.34, 6, 3.34, 0, 0, 24);
      for (const s of sides) {
        lathe(root, dark, 0, s * 3.59, 0, 4, 0.82, 4, 0, 0, 12);
        ring(root, steel, 0, s * 3.56, 0, 3.89, 0.11, half);
        ring(root, light, 0, s * 3.11, 0, 3.52, 0.12, half);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          const x = 3.87 * Math.sin(a),
            z = 3.87 * Math.cos(a);
          const nut = new T.CylinderGeometry(0.147, 0.164, 0.24, 6);
          nut.rotateX(half).rotateY(a);
          part(root, brass, nut, x, s * 3.39, z);
        }
        for (const t of sides) {
          lathe(root, dark, s * 3.07, 0, t * 1.96, 0.21, 6.68);
          lathe(root, steel, s * 3.01, 0, t * 2.12, 0.12, 6.66);
          for (const y of [-2.86, 2.86])
            lathe(root, steel, s * 3.07, y, t * 1.96, 0.31, 0.56);
        }
        ring(root, dark, 0, s * 3.86, 0, 3.8, 0.12, half);
        ring(root, light, 0, s * 2.87, 0, 3.29, 0.042, half);
        tube(root, brass, 0.1, [s * 2, 3.5, -1], [s * 2.6, 1, -1], [0, 0, -1]);
      }
      for (let i = 0; i < 17; i++)
        oval(
          root,
          glass,
          Math.sin(i * 2) * 2.4,
          i * 0.34 - 2.8,
          1.7,
          0.12,
          0.15,
          0.12,
        );
    }

    const { tendon } = k;
    const hide = mat("carapace", 0x254253, 0.34, 0.91, "cloth"),
      bone = mat("chitin", 0x90bcb2, 0.41, 0.86, "lacquer"),
      neural = mat("neuralPulse", 0x16ffc3, 0, 0.67, "energy", 0.85),
      eye = mat("ocelli", 0xadff48, 0, 0.72, "energy", 1);
    const dome = mat("cranialMembrane", 0x5488a4, 0, 0.71, "glass")
      .setAlphaMode("BLEND")
      .setBaseColorFactor([0.06, 0.36, 0.46, 0.34]);
    oval(creature, dome, -1.26, 8, 0, 8.32, 3.89, 4.28, -0.37);
    oval(creature, hide, -1.44, 6.52, 0, 7.72, 2.66, 3.67, -0.33);
    oval(creature, neural, -2.18, 8.34, 0, 5.87, 2.45, 3.14, -0.36);
    for (const s of sides) {
      for (let i = 0; i < 7; i++) {
        const x = -6.7 + i * 1.44,
          y = 8.32 - x * 0.36,
          z = Math.sqrt(1 - (x + 2) ** 2 / 41);
        tendon(
          creature,
          i % 2 ? neural : hide,
          [x, y + 2.28 * z, 0, 0.23],
          [x + 0.6, y + 1.66 * z, s * 2.48 * z, 0.45],
          [x - 0.23, y + 0.28, s * 3.39 * z, 0.34],
          [x + 0.32, y - 0.94, s * 3.21 * z, 0.19],
        );
      }
      tendon(
        creature,
        bone,
        [-8.66, 10.52, 0, 0.07],
        [-5, 8.19, 3.4 * s, 0.43],
        [1.91, 6.38, s * 3.68, 0.76],
        [5.2, 5.81, s * 2.48, 0.39],
        [7, 4.08, 0, 0.05],
      );
      oval(creature, hide, 4.28, 4.24, s * 1.55, 3.36, 2.33, 1.82, -0.58);
      for (let i = 0; i < 4; i++) {
        const x = 2.84 + i * 1.07,
          y = 5.06 - i * 0.54,
          z = s * (3.31 - 0.13 * i);
        oval(creature, dark, x, y, z, 0.85, 0.68, 0.54, -0.34);
        oval(
          creature,
          eye,
          x + 0.1,
          y,
          z + s * 0.38,
          0.51 - i * 0.05,
          0.37,
          0.25,
          -0.37,
        );
      }
      tendon(
        creature,
        bone,
        [2, 3, s * 2.33, 0.76],
        [5, 1, s * 2.66, 0.55],
        [7, 0.76, s * 1.38, 0.33],
        [8, 2, s * 0.58, 0.028],
      );
      for (let i = 0; i < 5; i++)
        tendon(
          creature,
          bone,
          [4 + i * 0.61, 3.15 - i * 0.16, s * 1.72, 0.27],
          [4.48 + i * 0.59, 2 - i * 0.24, s * 1.39, 0.018],
        );
    }
    tendon(
      creature,
      hide,
      [1, 5, 0, 2.22],
      [-4, 2, 0, 2.54],
      [-5, -3, 0, 1.87],
      [-1, -8, 0, 1.26],
      [4, -10, 0, 0.52],
      [5, -13, 0, 0.02],
    );
    for (let i = 0; i < 10; i++) {
      const x = -5.6 + 0.179 * (i - 4) ** 2,
        y = 3 - i * 1.23;
      oval(
        creature,
        bone,
        x,
        y,
        0,
        1.56 - i * 0.054,
        0.89,
        2.17 - i * 0.113,
        0.16 * (i - 4),
      );
      if (i < 7)
        for (const s of sides) {
          const z = s * (4.68 - 0.19 * i);
          tendon(
            creature,
            hide,
            [x, y, 0, 0.97],
            [-2, y - 0.86, z, 0.64],
            [2 - i * 0.42, y - 2, z * 0.57, 0.14],
          );
          tendon(
            creature,
            bone,
            [x, y + 0.15, 0, 0.62],
            [-2, y - 0.69, z * 1.06, 0.49],
            [2.71 - i * 0.51, y - 1.55, z * 0.67, 0.31],
            [2.16 - i * 0.54, y - 2.51, z * 0.37, 0.016],
          );
        }
    }
    for (const s of sides) {
      tendon(
        creature,
        hide,
        [-3, 2, s * 2.6, 1.56],
        [s * 7, -2, s * 4, 1.12],
        [s * 8, -6, s * 4, 0.63],
        [s * 5, -8, s * 5, 0.9],
      );
      for (let i = 0; i < 3; i++)
        tendon(
          creature,
          bone,
          [s * 5, -8, s * 5, 0.47],
          [s * (4 + i), -9, s * (4 + i), 0.29],
          [2 * s, -10 + i * 0.52, s * 5, 0.02],
        );
      for (let i = 0; i < 3; i++) {
        const z = (i - 1) * 3.2;
        tendon(
          creature,
          i === 1 ? bone : hide,
          [-2, -6, z * 0.3, 1.13],
          [s * (4 + i), -7 - i, z, 0.82],
          [s * (8 - i), -11, z, 0.45],
          [s * (5 - i * 2), -14 + i, z * 0.48, 0.23],
          [s * (2 - i * 3), -12 + i, z * 0.69, 0.014],
        );
      }
    }
    // Fit both variants into the original free-floating specimen envelope.
    const pieces = [...k.parts.get(creature)!.values()].flat();
    const box = new T.Box3();
    for (const g of pieces) {
      g.computeBoundingBox();
      box.union(g.boundingBox!);
    }
    const fit = new T.Vector3(18.814299, 26.338751, 10.6).divide(
      box.getSize(new T.Vector3()),
    );
    for (const g of pieces)
      g.translate(-box.min.x, -box.min.y, -box.min.z)
        .scale(fit.x, fit.y, fit.z)
        .translate(-9.485347, -14.42358, -5);
  } else if (name === "fg_truss") {
    for (const s of sides) {
      plate(root, dark, 0, s * 6, 0, 96, 2, 6);
      tube(
        root,
        dark,
        0.52,
        [-40, 0, s],
        [-12, -17 + s * 5, s],
        [19, -8, s],
        [42, 0, s],
      );
    }
    for (let x = -42; x < 48; x += 12) {
      plate(
        root,
        dark,
        x,
        0,
        0,
        2,
        17,
        3,
        Math.sin(x * 0.25) > 0 ? 0.78 : -0.78,
      );
      bolt(root, x, 0, 2);
    }
  } else if (name === "door_airlock") {
    for (const s of sides) {
      const leaf = joint(root, s > 0 ? "doorR" : "doorL", s * 14);
      shell(
        leaf,
        dark,
        0,
        0,
        0,
        [
          [-14, -32],
          [14, -32],
          [14, 32],
          [-14, 32],
        ],
        6,
      );
      shell(
        leaf,
        steel,
        0,
        0,
        3,
        [
          [-10, -22],
          [3, -25],
          [11, -16],
          [11, 18],
          [2, 25],
          [-10, 21],
        ],
        1.4,
      );
      plate(leaf, hot, -12 * s, 0, 4, 1, 40, 1);
      for (let i = -2; i <= 2; i++)
        plate(leaf, dark, 0, i * 6, 4, 16, 2, 1, 0.42 * s);
    }
  } else if (name === "boss_arena_act1") {
    plate(root, mat("abyss", 0x101a34, 0.2, 1), 0, 0, -56, 300, 240, 4);
    for (let i = 0; i < 4; i++) {
      ring(root, dark, 0, -28, -42 + i * 8, 93 + i * 14, 5);
      ring(root, i % 2 ? hot : light, 0, -28, -37 + i * 8, 93 + i * 14, 0.75);
    }
    for (const s of sides)
      for (const x of [94, 124]) {
        lathe(root, dark, s * x, 0, 0, 10, 224);
        for (let j = -90; j <= 90; j += 20) {
          lathe(root, steel, s * x, j, 0, 11, 4);
          lathe(root, s > 0 ? hot : light, s * x, j + 4, 0, 10.6, 2);
        }
      }
  } else if (name === "floor_deck") {
    plate(
      root,
      mat("caution", 0xffffff, 0.6, 1, "warning"),
      0,
      -3.4,
      11.51,
      32,
      3,
      0.18,
    );
    plate(root, rock, 0, -17, 0, 31.9, 27, 18, 0, 1);
    plate(root, dark, 0, -3, 0, 32, 6, 22);
    plate(root, steel, 0, -0.65, 0, 32, 1.3, 23);
    for (let i = -14; i < 16; i += 4) {
      plate(root, brass, i, -3.4, 11, 1.8, 3, 0.6, 0.52);
      plate(root, dark, i, -0.1, 0, 0.9, 0.5, 16, 0.05);
    }
    for (const s of sides) {
      plate(root, dark, 0, -17 + s * 8, 10, 32, 2, 3);
      for (const x of [-12, 0, 12]) bolt(root, x, -17 + s * 8, 11.6, 0.85);
      plate(root, rock, s * 8, -17, 9, 15.6, 12, 3, 0, 1);
      plate(root, rust, s * 8, -17, 11, 2, 15, 2, s * 0.7);
    }
  } else if (name === "steel_girder") {
    for (const s of sides) {
      plate(root, rust, s * 14, 0, 0, 3.8, 32, 7);
      plate(root, brass, s * 15, 0, 3.5, 1.2, 32, 1);
      plate(root, rust, 0, 0, s * 1.3, 3.5, 39, 2.4, s * 0.77);
      for (const t of sides) {
        plate(root, dark, s * 12, t * 13, 4, 7, 6, 1);
        bolt(root, s * 12, t * 13, 4.7, 1);
      }
    }
    for (const s of sides)
      for (let i = -12; i <= 12; i += 6) bolt(root, s * 14, i, 4, 0.48);
    plate(root, rust, 0, 0, 3, 6, 6, 1, 0.785);
    bolt(root, 0, 0, 4, 1.2);
  } else if (name === "overhead_pipe") {
    lathe(root, steel, 0, 0, 0, 3.5, 32, 3.5, half);
    for (const x of [-12, -9]) {
      lathe(root, dark, x, 0, 0, 4.6, 1.6, 4.6, half);
      bolt(root, x, 0, 4.7);
    }
    plate(root, brass, -10.5, 0, 4, 1.6, 8, 1);
    for (const x of [-12, -9])
      lathe(root, steel, x, 0, 0, 4.72, 0.31, 4.72, half);
  } else if (name === "copper_pipe") {
    lathe(root, rust, 0, 0, 0, 3.15, 32, 3.15, half);
    for (const x of [-13, -10]) {
      lathe(root, brass, x, 0, 0, 3.94, 1.25, 3.94, half);
      bolt(root, x, 0, 3.9);
    }
    for (const x of [-13, -10])
      lathe(root, dark, x, 0, 0, 4.02, 0.32, 4.02, half);
  } else if (name === "valve") {
    lathe(root, rust, 0, 0, 0, 5, 16, 5);
    lathe(root, brass, 0, 0, 3, 6, 4, 6, 0, half);
    part(root, rust, new T.TorusGeometry(6.55, 0.88, 8, 20), 0, 0, 6);
    for (let i = 0; i < 3; i++) plate(root, dark, 0, 0, 6, 13, 1, 1, i * 1.047);
    bolt(root, 0, 0, 7, 1.9);
    ring(root, hot, 0, 0, 6.87, 6.56, 0.13);
  } else if (name === "bracket") {
    plate(root, dark, 0, 1, 0, 7.7, 6, 5);
    plate(root, brass, 0, 2, 2.6, 7.8, 2, 1);
    bolt(root, 0, 0, 3, 1);
    shell(
      root,
      steel,
      0,
      0,
      3,
      [
        [-3, 2],
        [3, 2],
        [1, -2],
        [-1, -2],
      ],
      0.27,
    );
  } else if (name === "wall_block") {
    const alloy = mat("blueSteel", 0x405368, 0.79, 0.99);
    plate(root, dark, 0, 0, 0, 15.98, 7.98, 4.88, 0, 0.28);
    shell(
      root,
      alloy,
      0,
      0,
      2.36,
      [
        [-7.55, 2.91],
        [-6.86, 3.54],
        [7.55, 3.54],
        [7.55, -2.94],
        [6.88, -3.54],
        [-7.55, -3.54],
      ],
      0.43,
      0,
      0.16,
    );
    for (const s of sides)
      for (const t of sides)
        lathe(
          root,
          dark,
          s * 6.51,
          t * 2.56,
          2.76,
          0.34,
          0.15,
          0.29,
          0,
          half,
          6,
        );
  } else if (name === "lab_backdrop") {
    const city = joint(root, "windows", 0, 0, -28),
      wire = joint(root, "fence"),
      duct = joint(root, "ducts", 0, 0, -14);
    const dusk = mat("night", 0x112037, 0.25, 1),
      dim = mat("lab", 0x317788, 0.12, 1, "metal", 0.36);
    plate(city, dusk, 0, 0, 0, 128, 224, 6);
    for (let i = -54; i < 64; i += 22) {
      const h = 110 + Math.sin(i) * 56;
      plate(city, dark, i, h / 2 - 110, 5, 20, h, 5);
      lathe(duct, dusk, i, 0, 0, 3, 220);
      for (let j = -95; j < h - 110; j += 18) {
        for (let k = 0; k < 3; k++)
          if ((i + j + k) % 4)
            plate(city, dim, i + 4 + k * 2.18, j, 8, 1, 2, 1);
        lathe(duct, dark, i, j, 0, 3.45, 1);
      }
    }
    for (const x of [-48, 0, 48]) {
      plate(wire, dark, x, 0, 0, 8, 224, 6);
      plate(wire, dim, x, 0, 3, 1, 222, 0.6);
      for (const y of [-72, 0, 72]) {
        plate(wire, dark, x, y, 4, 19, 15, 4);
        for (let j = 0; j < 4; j++)
          plate(wire, dim, x - 3, y + j * 2 - 3, 6, 9 - j, 0.6, 0.6);
        plate(wire, hot, x + 5, y + 2, 6, 1, 2, 0.5);
      }
    }
  } else {
    plate(root, dark, 0, 0, -13, 233, 218, 26, 0, 10);
    for (const s of sides) {
      plate(root, steel, s * 109, 3, 0, 2, 187, 2);
      plate(root, brass, 0, s * 98 + 3, 0, 206, 1, 2);
      for (const t of sides) bolt(root, s * 108, t * 99, 1, 1.6);
    }
    for (let i = 0; i < 22; i++)
      plate(root, rock, -93 + i * 4, -101, 1, 2, 6, 1);
    for (const s of sides) {
      for (let i = -4; i <= 4; i++)
        plate(root, dark, s * 113, i * 18, 0, 4, 13, 1);
      plate(root, light, s * 107, 3, 0.56, 0.69, 186, 0.62);
    }
    plate(root, light, 87, -101, 1, 10, 2, 1);
  }
}
