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
        .setBaseColorFactor([0.06, 0.24, 0.28, 0.095]);
      const fluid = mat("serum", 0x2cfbb6, 0, 1, "glass")
        .setAlphaMode("BLEND")
        .setBaseColorFactor([0.01, 0.19, 0.15, 0.22])
        .setEmissiveFactor([0, 0.108, 0.098]);

      lathe(root, glass, 0, 0, 0, 3.19, 6.45, 3.19, 0, 0, 32);
      // Backlight behind the suspended body, keeping the front pane clear.
      fluid.setBaseColorFactor([0.01, 0.19, 0.15, 0.59]);
      part(
        root,
        fluid,
        new T.CylinderGeometry(
          3.1,
          3.1,
          6.2,
          32,
          1,
          true,
          Math.PI / 2,
          Math.PI,
        ),
        0,
        0,
        0,
      );
      fluid.setDoubleSided(true);
      for (const s of sides) {
        lathe(root, dark, 0, s * 3.49, 0, 4, 0.58, 4, 0, 0, 24);
        lathe(
          root,
          steel,
          0,
          s * 3.84,
          0,
          s > 0 ? 3.91 : 3.15,
          0.32,
          s > 0 ? 3.15 : 3.91,
          0,
          0,
          24,
        );
        lathe(
          root,
          dark,
          0,
          s * 3.15,
          0,
          s > 0 ? 3.24 : 3.85,
          0.38,
          s > 0 ? 3.85 : 3.24,
          0,
          0,
          24,
        );
        ring(root, light, 0, s * 2.97, 0, 3.22, 0.083, half);
        ring(root, steel, 0, s * 3.31, 0, 3.94, 0.055, half);
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8;
          part(
            root,
            brass,
            new T.BoxGeometry(0.33, 0.34, 0.19).rotateY(a),
            3.88 * Math.sin(a),
            s * 3.53,
            3.88 * Math.cos(a),
          );
        }
        // Narrow curved highlights and recessed pressure struts.
        lathe(root, steel, s * 3.33, 0, -0.55, 0.12, 6.35);
        lathe(root, fluid, s * 2.91, 0, 1.32, 0.064, 5.84);
        tube(
          root,
          dark,
          0.067,
          [s * 2.32, 3.2, 0],
          [s * 2.16, 1.1, 0.1],
          [s * 0.65, 0.78, 0],
        );
      }
      // Bow the lips toward the viewer in the shallow, nearly orthographic lab view.
      for (const material of [steel, dark, light, brass])
        for (const g of k.parts.get(root)!.get(material)!) {
          const v = g.attributes.position;
          for (let i = 0; i < v.count; i++) {
            const y = v.getY(i);
            if (Math.abs(y) > 2.8 && Math.abs(y) < 3.8)
              v.setY(i, y - (0.19 * v.getZ(i)) / 4);
          }
          g.computeVertexNormals();
        }
    }
    const { tendon } = k;
    const hide = mat("carapace", 0x09151e, 0.34, 0.91),
      bone = mat("chitin", 0x13272d, 0.41, 0.86),
      neural = mat("neuralPulse", 0x185355, 0, 0.67, "energy", 0.85),
      eye = mat("ocelli", 0x47bebb, 0, 0.72, "energy", 1);
    const dome = mat("cranialMembrane", 0x5488a4, 0, 0.71, "glass")
      .setAlphaMode("BLEND")
      .setBaseColorFactor([0.009, 0.032, 0.04, 0.76]);

    oval(creature, dome, -1.3, 7, 0, 2.93, 3.38, 2.72, 0.4);
    oval(creature, hide, -1.6, 6.5, 0, 2.55, 2.86, 2.48, 0.4);
    tendon(
      creature,
      hide,
      [-1, 6, 0, 1.55],
      [0.4, 3, 0, 3.32],
      [1, -1, 0, 1.69],
      [0.2, -3, 0, 2.07],
    );
    for (const s of sides) {
      oval(creature, eye, -3, 6, s * 1.84, 0.76, 0.24, 0.34, -0.4);
      tendon(
        creature,
        dark,
        [s * 8, 13, -2, 0.33],
        [s * 7, 6, -3, 0.28],
        [s * 5, 3, -2, 0.41],
        [s * 2, 3, 0, 0.55],
      );
      tendon(
        creature,
        hide,
        [0, 3, 0, 1.8],
        [s * 4, 3 - s, s, 1.45],
        [s * 6, -1 - s, 2 * s, 0.86],
        [s * 7, -6 - s, 2 * s, 0.57],
      );
      for (let i = 0; i < 3; i++) {
        tendon(
          creature,
          bone,
          [s * 7, -6 - s, 2 * s, 0.46],
          [s * (6 + i), -7 - s, i * s, 0.29],
          [s * (5 + i), -9 - s + i * 0.4, i * s, 0.04],
        );
        tendon(
          creature,
          bone,
          [s * 3, 4 - i * 1.4, 0, 0.53],
          [s * 2, 3 - i * 1.4, 2.4, 0.54],
          [0, 2 - i * 1.4, 2.7, 0.18],
        );
      }
      tendon(
        creature,
        hide,
        [s, -3, 0, 1.5],
        [s * 2.6, -6 + s, s, 1.21],
        [s * 2 - 1, -9 + s, 2 * s, 0.76],
        [s * 3, -13 + s, s, 0.55],
        [s * 3 - 1, -15 + s, s, 0.11],
      );
      tendon(
        creature,
        bone,
        [s * 2, -4, 0, 0.67],
        [s * 3, -6 + s, s, 0.8],
        [s * 2 - 1, -9 + s, 2 * s, 0.31],
      );
    }
    tendon(
      creature,
      neural,
      [1, 5, 2, 0.25],
      [0, 2, 3, 0.32],
      [0.6, -2, 2, 0.11],
    );
    // Fit both variants into the original free-floating specimen envelope.
    const pieces = [...k.parts.get(creature)!.values()].flat();
    const box = new T.Box3();
    for (const g of pieces) {
      g.computeBoundingBox();
      box.union(g.boundingBox!);
    }
    const fit = new T.Vector3(
      18.814298629760742,
      26.3387508392334,
      10.600000381469727,
    ).divide(box.getSize(new T.Vector3()));
    for (const g of pieces)
      g.translate(-box.min.x, -box.min.y, -box.min.z)
        .scale(fit.x, fit.y, fit.z)
        .translate(-9.485346794128418, -14.423580169677734, -5);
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

      dark.setBaseColorFactor([0.021, 0.036, 0.056, 1]).setRoughnessFactor(0.7);
      steel
        .setBaseColorFactor([0.14, 0.42, 0.55, 1])
        .setEmissiveFactor([0.02, 0.22, 0.29]);
      hot.setEmissiveFactor([1, 0.014, 0.009]);
      for (const t of sides) {
        shell(
          leaf,
          dark,
          0,
          0,
          3.6,
          [
            [-11 * s, 3 * t],
            [4 * s, 3 * t],
            [12 * s, 11 * t],
            [12 * s, 30 * t],
            [-5 * s, 30 * t],
            [-11 * s, 24 * t],
          ],
          1.5,
        );
        shell(
          leaf,
          steel,
          0,
          0,
          3.4,
          [
            [-12 * s, 6 * t],
            [-11 * s, 6 * t],
            [-11 * s, 24 * t],
            [-6 * s, 29 * t],
            [-12 * s, 25 * t],
          ],
          0.4,
        );
        for (let i = 0; i < 3; i++)
          plate(
            leaf,
            dark,
            s * (2 + i * 3),
            t * 18,
            4.1,
            1.3,
            12,
            0.8,
            -s * t * 0.29,
          );
      }
      shell(
        leaf,
        dark,
        0,
        0,
        3.7,
        [
          [-13 * s, -5],
          [-4 * s, -5],
          [3 * s, 0],
          [-4 * s, 5],
          [-13 * s, 5],
        ],
        1.35,
      );
      plate(leaf, hot, -10 * s, 0, 4.25, 1.4, 6, 0.5);
      plate(leaf, steel, -4 * s, 0, 4.24, 6, 0.54, 0.5);
    }
  } else if (name === "boss_arena_act1") {
    plate(root, mat("abyss", 0x101925, 0.23, 1), 0, -24, -56, 300, 288, 4);
    for (const s of sides) {
      for (const x of [94, 124]) {
        lathe(root, dark, s * x, 0, 0, 10, 224);
        for (const y of [-87, -23, 47, 89])
          lathe(root, steel, s * x, y, 0, 11, 4);
        plate(root, hot, s * x, 46, 10, 2, 3, 1);
      }
      for (const z of [-44, -19]) {
        plate(root, dark, s * 83, 3, z, 8, 106, 7);
        plate(root, steel, s * 62, 69, z, 7, 59, 6, s * 0.81);
        plate(root, dark, s * 21, 89, z, 43, 8, 8);
      }

      plate(root, dark, s * 21, 74, -36, 43, 3, 6);
      plate(root, steel, s * 21, 68, -43, 42, 1.8, 3);
      if (s === 1) {
        // Recess one oblique clerestory below the HUD behind the lintel.
        plate(root, dark, 9, 70, -50, 27, 12, 3, -0.29);
        shell(
          root,
          light,
          9,
          70,
          -47,
          [
            [-10, 2],
            [9, -3],
            [11, -1],
            [-7, 4],
          ],
          0.36,
        );
        plate(root, steel, 9, 68.95, -46, 24, 1.3, 1, -0.28);
      }
      tube(
        root,
        dark,
        1.2,
        [s * 114, 98, -8],
        [s * 76, 62, -8],
        [s * 35, 78, -8],
        [s * 19, 97, -8],
      );
      tube(
        root,
        steel,
        0.6,
        [s * 88, 87, -6],
        [s * 59, 59, -6],
        [s * 27, 86, -6],
      );
    }
  } else if (name === "floor_deck") {
    const wet = mat("caution", 0x293645, 0.87, 0.42);
    plate(root, steel, 0, -0.65, 0, 32, 1.3, 23, 0, 0.23);
    plate(root, wet, 0, -0.09, 0, 31.91, 0.32, 21, 0, 0.09);
    plate(root, dark, 0, -3, 0, 32, 5, 22);
    plate(root, rock, 0, -17, 0, 31.9, 27, 18, 0, 1);
    for (let x = -14; x < 16; x += 2)
      plate(root, dark, x, 0.04, -7, 0.53, 0.2393668, 4, 0, 0.08);
    for (const y of [-7, -24]) {
      plate(root, brass, 0, y, 10, 32, 2, 3);
      for (const x of [-12, 12]) bolt(root, x, y, 11.6, 0.65);
    }
    for (const x of [-13, 13]) plate(root, rust, x, -15, 10, 2, 23, 4);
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
    const alloy = mat("blueSteel", 0x232d39, 0.79, 0.99);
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

    const dusk = mat("night", 0x11192d, 0.28, 0.94),
      dim = mat("lab", 0x438899, 0.24, 0.72, "metal", 0.32);
    dark.setBaseColorFactor([0.018, 0.031, 0.052, 1]).setRoughnessFactor(0.79);
    const bar = (
      p: typeof root,
      m: typeof dark,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      a = 0,
    ) => part(p, m, new T.BoxGeometry(w, h, d), x, y, z, a);
    bar(city, dusk, 0, 0, 0, 128, 224, 6);
    for (const x of [-44, 19]) {
      for (const y of [-70, 14, 82]) {
        bar(city, dark, x, y, 6, 30, 47, 5);
        bar(city, dusk, x, y, 9, 26, 41, 3);
        for (let i = -3; i <= 3; i++)
          part(
            city,
            dark,
            new T.BoxGeometry(24, 3, 4).rotateX(-0.55),
            x,
            y + i * 5,
            11,
          );
        bar(city, dim, x, y + 20, 11, 21, 0.8, 1);
      }
    }
    for (const x of [-60, -27, -19, 38, 44, 61]) {
      const r = x === -19 ? 4 : 2;
      lathe(duct, dark, x, 0, 0, r, 224, r, 0, 0, 8);
      for (const y of [-87, -24, 46, 92])
        lathe(duct, dusk, x, y, 0, r + 1, 4, r + 1, 0, 0, 8);
    }
    for (const x of [-8, 55]) {
      bar(wire, dark, x, 0, 0, 10, 224, 6);
      bar(wire, dusk, x, 0, 3, 6, 224, 2);
      for (const y of [-75, 0, 75]) {
        for (const t of sides)
          bar(wire, dark, x - 23, y + 15 * t, -3, 53, 4, 5, t * 0.62);
        bar(wire, dark, x, y, 4, 22, 12, 4);
        bar(wire, hot, x + 6, y, 6, 1, 2, 0.6);
        bar(wire, dim, x - 2, y, 6, 9, 1, 0.6);
        bar(wire, dim, x - 2, y + 24, 4, 1, 26, 0.5);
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
