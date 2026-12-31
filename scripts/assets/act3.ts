import * as T from "three";
import type { Node, Material } from "@gltf-transform/core";
import type { Kit } from "./geometry";

// Faceted armour with an inset face. Coordinates are in bind space, including for articulated parts.
export function act3(k: Kit) {
  const { name, root: r, joint, part, mat, sides } = k;
  function facet(
    n: Node,
    m: Material,
    z: number,
    d: number,
    xy: number[],
    inset = 0.64,
  ) {
    const pts: T.Vector2[] = [];
    for (let i = 0; i < xy.length; i += 2)
      pts.push(new T.Vector2(xy[i], xy[i + 1]));
    if (T.ShapeUtils.isClockWise(pts)) pts.reverse();
    const c = pts
      .reduce((v, p) => v.add(p), new T.Vector2())
      .divideScalar(pts.length);
    const positions: number[] = [],
      uv: number[] = [];
    for (const s of sides) {
      const face = pts.map((p) => p.clone().lerp(c, 1 - inset));
      function tri(
        a: T.Vector2,
        b: T.Vector2,
        h: T.Vector2,
        za: number,
        zb: number,
        zh: number,
      ) {
        for (const i of s > 0 ? [0, 1, 2] : [2, 1, 0]) {
          const p = [a, b, h][i];
          positions.push(p.x, p.y, z + (s * d * [za, zb, zh][i]) / 2);
          uv.push(p.x / 12, p.y / 12);
        }
      }
      for (const [a, b, h] of T.ShapeUtils.triangulateShape(face, []))
        tri(face[a], face[b], face[h], 1, 1, 1);
      pts.forEach((p, i) => {
        const j = (i + 1) % pts.length;
        tri(p, pts[j], face[j], 0, 0, 1);
        tri(p, face[j], face[i], 0, 1, 1);
      });
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const [x, y, w] = n.getWorldTranslation();
    part(n, m, g, -x, -y, -w);
  }
  const dark = mat("darkShell", 0x36494a, 0.57, 0.86),
    amber = mat("amberAccent", 0xff991b, 0.35, 0.7, "energy", 0.85),
    red = mat("furnaceRed", 0xff2709, 0.35, 0.65, "energy", 1),
    green = mat("greenRim", 0x74edac, 0.3, 0.6, "energy", 0.45);
  if (name === "boss_beetle") {
    const shell = mat("blackShell", 0x343344, 0.69, 0.72),
      gold = mat("brushedGold", 0xd49338, 0.83, 0.76);
    const core = joint(r, "core", 7, 4),
      gun = joint(r, "muzzle", 14, -2);
    facet(
      r,
      shell,
      0,
      12,
      [-17, 4, -10, 11, 2, 12, 10, 8, 11, -2, 3, -6, -10, -5],
    );
    facet(
      core,
      red,
      0,
      15,
      [2, 5, 6, 9, 11, 7, 13, 4, 10, 0, 6, -1, 2, 2],
      0.52,
    );
    facet(gun, gold, 0, 7, [7, -1, 12, -0.5, 14, -2, 13, -4, 8, -5]);
    facet(gun, red, 0, 4, [12, -1.5, 14.5, -1.5, 14.5, -3, 12, -3]);
    for (const s of sides) {
      const side = s > 0 ? "L" : "R",
        wing = joint(r, "carapace" + side, 1, 9, s * 3),
        jaw = joint(r, "mandible" + side, 9, -2, s * 4),
        leg = joint(r, "leg" + side, -2, -4, s * 5);
      facet(
        wing,
        gold,
        s * 4,
        7,
        [-20, 3, -15, 10, -6, 16, 3, 13, 5, 10, -2, 2, -12, -1],
      );
      facet(
        wing,
        shell,
        s * 5,
        8,
        [-19, 4, -14, 10, -6, 15, 3, 12, -1, 5, -10, 0],
        0.48,
      );
      for (let i = 0; i < 3; i++) {
        const x = -16 + 4 * i,
          y = 5 + 2 * i;
        facet(wing, gold, s * (8.1 + i * 0.46), 0.9, [
          x,
          y,
          x + 6,
          y + 3,
          x + 4,
          y + 0.3,
          x - 1,
          y - 1,
        ]);
      }
      facet(wing, gold, s * 7, 3, [-7, 0, 0, 9, 6, 11, 2, 6, 1, 2, -2, -2]);
      facet(r, shell, s * 4, 6, [2, 9, 7, 13, 16, 15, 12, 11, 10, 8, 6, 7]);
      facet(r, gold, s * 6, 2, [5, 9, 11, 11, 16, 15, 13, 10, 9, 8]);
      facet(core, gold, s * 7.4, 1, [4, 5, 7, 8.5, 12, 7, 8, 7, 5, 4], 0.83);
      // Split furnace shroud: leave a sight line along both +X and +Z.
      facet(r, shell, s * 5.2, 4.6, [7, 8, 12, 9, 14, 6, 13, 3, 11, 5]);
      facet(r, gold, s * 6, 2, [8, 8, 12, 8, 14, 6, 13, 5]);
      facet(r, shell, s * 5, 5, [5, -1, 9, 2, 14, 3, 12, -1, 8, -2]);
      facet(r, gold, s * 6, 2, [7, 0, 11, 2, 14, 3, 11, 1]);
      facet(r, shell, s * 2, 4, [9, 8, 12, 8, 14, 6, 12, 5.5]);
      facet(r, gold, s * 2.2, 3.6, [10, 1, 14, 2, 13, 3, 11, 2.7]);
      facet(core, shell, s * 7.55, 0.6, [6, 4, 8, 6, 9, 4, 7, 1]);
      facet(
        jaw,
        shell,
        s * 5,
        4,
        [7, -1, 11, -2, 16, -6, 20, -1, 18, -8, 13, -9, 8, -6],
      );
      facet(jaw, gold, s * 6, 2, [10, -5, 16, -7, 20, -1, 18, -8, 13, -9]);
      for (const x of [12, 14, 16])
        facet(jaw, gold, s * 5, 1.4, [x, -6, x + 1, -3, x + 2, -7]);
      for (const [hip, knee, tip, h] of [
        [-9, -16, -19, 0],
        [-4, -8, -5, -5],
        [2, 6, 10, -4],
      ]) {
        facet(leg, shell, s * 6, 4, [
          hip - 2,
          -3,
          knee - 2,
          h,
          knee,
          h + 2,
          hip + 3,
          -4,
          hip,
          -7,
        ]);
        facet(leg, gold, s * 7, 3, [
          knee - 2,
          h,
          knee,
          h + 2,
          knee + 2,
          h - 2,
          knee,
          h - 5,
        ]);
        facet(leg, shell, s * 8, 4, [
          knee - 1.6,
          h,
          knee + 1,
          h - 1,
          tip + 1,
          -13,
          tip,
          -16,
          tip - 1,
          -11,
        ]);
        facet(leg, gold, s * 9, 0.9, [
          knee,
          h - 2,
          tip + 1,
          -13,
          tip,
          -16,
          tip,
          -11,
        ]);
      }
    }
  } else if (name === "beetle_bolt") {
    const hot = mat("hotRed", 0xff1005, 0.2, 0.4, "energy", 1),
      tip = mat("whiteTip", 0xffefe4, 0.1, 0.4, "energy", 1);
    const core = joint(r, "core"),
      tail = joint(r, "tail", -2);
    facet(tail, hot, 0, 3, [-8, 0, 1, 2, 1, -2]);
    for (const s of sides) facet(tail, hot, 0, 2, [-6, 4 * s, 4, s, 0, 0]);
    facet(core, hot, 0, 8, [-3, 0, 1, 3.2, 7, 0, 1, -3.2], 0.35);
    facet(core, tip, 0, 5, [2, 0, 4, 1.6, 8, 0, 4, -1.6]);
  } else if (name === "water_leaper") {
    const body = joint(r, "body"),
      fin = joint(body, "fin", 0, 3),
      jaw = joint(body, "jaw", 4, -2);
    facet(
      body,
      dark,
      0,
      10,
      [-10, 0, -1, 5, 7, 4, 12, 1, 10, 0, 4, -1, 1, -5, -5, -4],
    );
    facet(body, dark, 0, 3, [-12, 4, -6, 0, -11, -6, -10, 0]);
    for (let i = 0; i < 4; i++) {
      const x = -8 + i * 3;
      facet(fin, dark, 0, 3, [
        x,
        1,
        x - 2,
        8 - Math.abs(i - 2) * 1.5,
        x + 5,
        3,
      ]);
    }
    facet(jaw, dark, 0, 5, [0, -4, 4, -2, 11, -4, 7, -6, 1, -6]);
    for (const s of sides) {
      facet(body, dark, s * 4, 4, [2, 2, -3, -2, -8, -8, 1, -5]);
      facet(body, green, s * 4.8, 1, [1, 3, 9, 2, 6, 0.6]);
      facet(body, green, s * 5.6, 0.6, [-6, -6, 0, 1, 1, 0]);
      for (const x of [5, 7, 9])
        facet(jaw, green, s * 1.6, 0.7, [x, -4, x + 1, -1.6, x + 1.5, -4.4]);
    }
  } else if (name === "spore_turret") {
    const bulb = joint(r, "bulb"),
      gun = joint(bulb, "muzzle", 7, 1);
    facet(bulb, red, 0, 9, [-6, 1, -3, 6, 4, 4, 7, 1, 3, -3, -4, -4]);
    for (const s of sides) {
      facet(r, dark, 0, 10, [0, -3, s * 4, -4, s * 8, -8, 0, -7]);
      facet(bulb, dark, s * 3, 6, [-8, 6, -2, 3, 3, -3, -1, -6, -6, -3]);
      facet(bulb, dark, s * 2, 4, [-5, 8, 4, 6, 8, 2, 2, 3]);
      facet(gun, dark, s * 3, 2, [1, 3, 8, 3, 7, -2, 2, -2]);
      facet(bulb, red, s * 5.9, 0.2, [-5, 2, -2, 1, 0, -3]);
    }
    facet(gun, red, 0, 4, [4, 2, 7.5, 2, 7.5, -1, 4, -1]);
  } else if (name === "leaper") {
    const torso = joint(r, "torso"),
      legs = joint(r, "legs", -2);
    facet(torso, dark, 0, 8, [-9, 2, -3, 5, 7, 4, 12, 0, 8, -3, -3, -3]);
    for (const s of sides) {
      facet(legs, dark, s * 4, 4, [-1, -4, -4, -3, -10, 8, -5, 6]);
      facet(legs, dark, s * 4, 3, [-10, 8, -8, 3, -12, -8, -12, -3]);
      facet(legs, dark, s * 3, 3, [3, -1, 6, -1, 10, -8, 7, -7]);
      facet(torso, amber, s * 3, 2, [5, 3, 11, 1, 8, -0.5, 6, 0]);
      facet(legs, amber, s * 5.6, 0.6, [-9, 7, -6, 5, -4, 0]);
    }
  } else if (name === "forest_gunner") {
    const hip = joint(r, "pelvis", 0, -1),
      chest = joint(hip, "torso", 0, 3),
      head = joint(chest, "head", 2, 10);
    facet(hip, dark, 0, 6, [-4, 1, 2, 2, 3, -2, -2, -4]);
    facet(chest, dark, 0, 4, [-0.8, 13.5, 2, 13, 3, 10, -1, 10]);
    facet(chest, dark, 0, 8, [-4, 10, 0, 13, 5, 10, 3, 2, -2, 0]);
    facet(head, dark, 0, 5, [-1, 14, 1, 16, 4, 16, 5, 14, 3, 11.8, 0, 12]);
    facet(head, amber, 0, 5.2, [1, 14.6, 5, 14.4, 4, 13.5, 2, 13.7]);
    facet(chest, dark, 0, 5, [-12, 10, -4, 11, -2, 5, -6, 3, -9, 6]);
    for (const s of sides) {
      const t = s > 0 ? "L" : "R",
        arm = joint(chest, "arm" + t, 0, 7, s * 4),
        fore = joint(arm, "forearm" + t, -2, -5),
        leg = joint(hip, "leg" + t, 0, 0, s * 2),
        shin = joint(leg, "shin" + t, s * 4, -7);
      facet(arm, dark, s * 4, 6, [-5, 10, -2, 12, 2, 10, 0, 5, -3, 3]);
      facet(arm, amber, s * 6.7, 0.4, [-4, 10, 0, 11, 1, 10]);
      facet(fore, dark, s * 4, 3, [-3, 5, -1, 3, 6, 6, 5, 8, 1, 7]);
      const x = 4 * s;
      facet(leg, dark, s * 2, 4, [-2, -1, 2, -1, x + 2, -7, x, -10, x - 2, -7]);
      facet(shin, dark, s * 2, 3.5, [
        x - 1.6,
        -7,
        x + 1,
        -7,
        x * 1.6 + 1,
        -15,
        x * 1.6 - 1,
        -16,
      ]);
      facet(shin, dark, s * 2, 3, [
        x * 1.6 - 1,
        -14,
        x * 1.6 + 1,
        -14,
        x * 1.6 + 4,
        -16,
        x * 1.6 - 1,
        -16,
      ]);
    }
    const cannon = joint(chest, "cannon", 3, 5, 3),
      muzzle = joint(cannon, "muzzle", 9);
    facet(cannon, dark, 3, 5, [0, 9, 2, 10, 10, 10, 12, 8, 11, 5, 2, 5]);
    facet(muzzle, amber, 3, 4, [10, 9, 12, 9, 12, 6, 10, 6]);
    facet(cannon, amber, 5.5, 0.3, [2, 8, 9, 8, 8, 7, 3, 7]);
  } else stage();

  function stage() {
    const bark = mat("bark", 0x233230, 0.1, 0.97, "stone"),
      moss = mat("moss", 0x73976c, 0.16, 0.9, "stone"),
      steel = mat("steel", 0x455859, 0.65, 0.88),
      slate = mat("slate", 0x273836, 0.2, 0.78, "wet_rock");
    function box(
      n: Node,
      m: Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      a = 0,
    ) {
      part(n, m, new T.BoxGeometry(w, h, d), x, y, z, a);
    }
    if (name === "forest_floor") {
      box(r, slate, 0, -16, 0, 32, 32, 16);
      for (const [x, w, h] of [
        [-16, 11, 29],
        [-6, 7, 19],
        [0, 13, 32],
        [10, 6, 24],
      ]) {
        facet(r, slate, 7, 6, [
          x,
          -2,
          x + w,
          -1,
          x + w - 2,
          -h * 0.7,
          x + 2,
          -h,
        ]);
        facet(r, moss, 9, 2, [x, 0, x + w, 0, x + w - 2, -2, x + 2, -w * 0.5]);
      }
      box(r, slate, 0, -1, -9, 32, 2, 2);
    } else if (name === "forest_vine") {
      const grip = joint(r, "grip");
      for (const s of sides) {
        const curve = new T.CatmullRomCurve3(
          Array.from(
            { length: 17 },
            (_, i) =>
              new T.Vector3(
                i - 8,
                -4 + s * 2.5 * Math.cos((i * Math.PI) / 8),
                s * 2.5 * Math.sin((i * Math.PI) / 8),
              ),
          ),
        );
        for (const [m, rad] of [
          [bark, 1.5],
          [green, 0.35],
        ] as const) {
          const g = new T.TubeGeometry(curve, 24, rad, 8);
          const v = g.attributes.position;
          for (let i = 0; i < v.count; i++) {
            const t = Math.floor(i / 9) / 24,
              a = ((i % 9) * Math.PI) / 4;
            const p = curve.getPoint(t);
            v.setXYZ(i, p.x, p.y + rad * Math.cos(a), p.z - rad * Math.sin(a));
          }
          g.computeVertexNormals();
          part(grip, m, g, 0, m === green ? 0.65 : 0, m === green ? 1.1 : 0);
        }
      }
    } else if (name === "base_deck") {
      const cap = joint(r, "cap"),
        belt = joint(r, "belt");
      k.plate(cap, steel, 0, -1.5, 0, 32, 3, 15.6, 0, 0.55);
      box(belt, steel, 0, -9, 0, 32, 14, 12);
      for (const s of sides) box(cap, amber, 0, -1, s * 7.75, 32, 0.65, 0.5);
      for (let x = -16; x < 16; x += 8) {
        facet(belt, steel, 6, 3.4, [x, -4, x + 5, -4, x + 8, -13, x + 3, -13]);
        if (x < 0) box(belt, amber, x + 4, -8, 7.85, 4, 0.7, 0.3, -0.9);
      }
    } else if (name === "forest_backdrop") {
      const haze = mat("canopy", 0x38574b, 0.08, 0.98, "stone");
      for (let i = 0; i < 13; i++) {
        const x = -156 + i * 26 + 8 * Math.sin(i * 7),
          z = -126 + (i % 3) * 26,
          w = 4 + (i % 3) * 4,
          b = x + 18 * Math.cos(i * 3),
          wood = i % 3 === 0 ? haze : bark;
        facet(r, wood, z, 12, [
          x - w * 2,
          -120,
          x - w,
          -48,
          b - w,
          65,
          b - 4,
          144,
          b + 7,
          139,
          b + w,
          54,
          x + w,
          -65,
          x + w * 2,
          -120,
        ]);
        for (let j = 0; j < 4; j++) {
          const s = j % 2 ? 1 : -1,
            y = 25 + j * 26 + 19 * Math.sin(i + j),
            end = b + (29 + 13 * Math.sin(i * 12 + j)) * s;
          facet(r, wood, z + 2, 5, [
            b,
            y - 3,
            end,
            y + 26,
            end - 12 * s,
            y + 22,
            b,
            y + 5,
          ]);
          for (let l = 0; l < 3; l++) {
            const u = end - 11 * s * l,
              v = y + 25 + 7 * Math.sin(l + i);
            facet(r, wood, z + 3, 4, [
              u - 13,
              v,
              u,
              v + 14,
              u + 13,
              v + 1,
              u + 6,
              v - 3,
              u + 2,
              v - 5 - 11 * Math.abs(Math.sin(u)),
            ]);
          }
        }
      }
      for (const x of [-66, 76]) {
        const y = x < 0 ? 22 : 46;
        for (const s of sides)
          box(r, steel, x + 10 * s, y - 74, -62, 3, 148, 4, s * 0.045);
        for (let i = 0; i < 6; i++)
          box(
            r,
            steel,
            x,
            y - 11 - i * 22,
            -61,
            2,
            30,
            3,
            i % 2 ? 0.74 : -0.74,
          );
        facet(r, steel, -61, 12, [
          x - 18,
          y + 12,
          x + 18,
          y + 12,
          x + 10,
          y - 3,
          x - 10,
          y - 3,
        ]);
        box(r, amber, x, y + 7, -55, 20, 1, 1);
        box(r, steel, x, y + 18, -60, 4, 15, 3);
        box(r, steel, x, y + 24, -60, 16, 8, 9, -0.4);
        box(r, amber, x + 7.5, y + 21, -59, 2, 6, 9, -0.4);
      }
      box(r, slate, 0, -101, -56, 330, 41, 6);
      for (let i = 0; i < 26; i++)
        box(
          r,
          haze,
          142 * Math.sin(i * 5),
          -82 - (i % 10) * 3,
          -52,
          4 + (i % 5) * 5,
          0.6,
          1,
        );
    } else if (name === "base_backdrop") {
      box(r, bark, 0, 0, -118, 340, 264, 8);
      for (const x of [-154, -83, -26, 49, 112]) {
        facet(
          r,
          steel,
          -105,
          19,
          [x, -130, x, 85, x + 21, 130, x + 70, 130, x + 63, -68, x + 32, -130],
          0.81,
        );
        for (const h of [-96, 34 + 21 * Math.sin(x), 104]) {
          box(r, slate, x + 22, h, -89, 36, 23, 6);
          for (let i = 0; i < 5; i++)
            box(
              r,
              i === 1 ? amber : steel,
              x + 22,
              h - 8 + 4 * i,
              -80,
              31,
              i === 1 ? 0.7 : 2,
              3,
            );
        }
        for (const s of sides)
          box(r, steel, x + 16 + s * 6, 0, -70, 5, 300, 10, -0.34);
        for (const h of [-68, 62]) {
          box(r, steel, x + 38, h, -72, 44, 3, 6);
          box(r, slate, x + 38, h + 4, -72, 43, 2, 4);
          box(r, steel, x + 51, h - 10, -68, 4, 24, 7, -0.72);
        }
        box(r, slate, x + 37, -32, -62, 60, 11, 8);
      }
    } else if (name === "boss_arena_act3") {
      const black = mat("blackSteel", 0x253338, 0.65, 0.91),
        gold = mat("goldEdge", 0xcf913e, 0.65, 0.62),
        wet = mat("wetFloor", 0x516563, 0.71, 0.42);
      for (const [id, x, y, w] of [
        ["floor", 0, -90, 256],
        ["leftDeck", -48, -42, 64],
        ["rightDeck", 48, -10, 64],
      ] as const) {
        const deck = joint(r, id, x, y);
        box(deck, wet, 0, -1, 0, w, 2, 20);
        box(deck, gold, 0, -1, 10, w, 1.2, 1);
        box(deck, black, 0, -6, 0, w, 8, 18);
        for (let i = 8; i < w; i += 16)
          box(
            deck,
            black,
            i - w / 2,
            -6,
            9,
            3,
            11,
            2,
            i % 32 === 8 ? 0.88 : -0.88,
          );
        if (id === "floor") box(deck, black, 0, -20, 0, w, 20, 18);
      }
      for (const s of sides) {
        facet(r, black, -82, 25, [
          s * 56,
          -100,
          s * 103,
          83,
          s * 130,
          109,
          s * 150,
          -100,
        ]);
        for (let j = 0; j < 7; j++)
          box(r, black, s * (66 + j * 9), -20, -56, 5, 168, 7, -s * 0.19);
        for (let j = 0; j < 4; j++)
          box(r, gold, s * 108, 53 - j * 5, -52, 15, 1, 2);
      }
      for (const y of [-78, 70]) {
        for (const dy of [-9, 9]) box(r, black, 0, y + dy, -96, 280, 3, 5);
        for (let i = -6; i <= 6; i++)
          box(r, black, i * 20, y, -96, 2, 27, 4, i % 2 ? 0.84 : -0.84);
      }
    } else throw Error(name);
  }
}
