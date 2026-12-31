import { fitEnvelope } from "../envelope";
import * as T from "three";
import type { Kit } from "../geometry";
export function canyon(k: Kit) {
  const {
    root: p,
    joint,
    name,
    part,
    mat,
    dark,
    steel,
    brass,
    hot,
    light,
    bolt,
    tube,
    form,
    oval,
    sides,
  } = k;
  dark.setBaseColorFactor([0.009, 0.012, 0.021, 1]);
  brass.setBaseColorFactor([0.085, 0.056, 0.045, 1]);
  steel.setBaseColorFactor([0.15, 0.17, 0.21, 1]);
  if (name === "falling_rock" || name === "moving_platform")
    light
      .setBaseColorFactor([0.7, 0.024, 0.005, 1])
      .setEmissiveFactor([0.8, 0.018, 0.004]);
  const stone = mat("wetBasalt", 0x293348, 0.02, 1, "wet_rock"),
    shale = mat("lichen", 0x465366, 0, 1, "wet_rock"),
    cement = mat("spillway", 0x242d40, 0.02, 1, "concrete");
  const water = mat("cascade", 0x59bbe2, 0, 1, "water")
    .setAlphaMode("BLEND")
    .setBaseColorFactor([0.085, 0.22, 0.36, 0.48])
    .setDoubleSided(true);
  const foam = mat("spindrift", 0x97b9d0, 0, 0.9, "water");
  function slab(
    m: typeof dark,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
    parent = p,
  ) {
    const u = w / 2,
      v = h / 2,
      r = Math.min(u * 0.31, v * 0.38, 1.8);
    const path = [
      [-u + r, v],
      [u - r, v],
      [u, v - r],
      [u, -v + r],
      [u - r, -v],
      [-u + r, -v],
      [-u, -v + r],
      [-u, v - r],
    ];
    const g = new T.ExtrudeGeometry(
      new T.Shape(path.map(([a, b]) => new T.Vector2(a, b))),
      { depth: d, bevelEnabled: false },
    ).translate(0, 0, -d / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) / 32, uv.getY(i) / 32);
    part(parent, m, g, x, y, z, a);
  }
  function crag(
    m: typeof dark,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    i: number,
  ) {
    const g = new T.DodecahedronGeometry(1, 0),
      v = g.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const a = v.getX(j),
        b = v.getY(j),
        c = v.getZ(j),
        f = 0.92 + 0.15 * Math.sin(9 * a + 5 * b + i * 13 + c * 12);
      v.setXYZ(
        j,
        (a * f + (0.21 + 0.22 * Math.sin(i)) * b) * w,
        b * h * f,
        c * d * f,
      );
    }
    g.computeVertexNormals();
    const uv = g.attributes.uv;
    for (let j = 0; j < v.count; j++)
      uv.setXY(
        j,
        (v.getX(j) + v.getZ(j) * 0.37 + x) / 48,
        (v.getY(j) + v.getZ(j) * 0.41 + y) / 48,
      );
    part(p, m, g, x, y, z);
  }
  function falls(
    parent: typeof p,
    w: number,
    h: number,
    layers: number,
    dx = 0,
    dy = 0,
    dz = 0,
  ) {
    for (let j = 0; j < layers; j++) {
      const g = new T.PlaneGeometry(w, h, 16, 12),
        v = g.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const x = v.getX(i),
          t = 0.5 - v.getY(i) / h;
        v.setX(
          i,
          x * (0.84 + 0.16 * t * t + 0.035 * Math.sin(11 * t + j)) +
            0.3 * Math.sin(x * 3 + j),
        );
        v.setZ(
          i,
          w *
            (0.12 * Math.sin(t * 3) +
              0.14 * t ** 6 +
              0.025 * Math.sin(x * 2 + t * 8 + j) -
              0.08 * j),
        );
      }
      g.computeVertexNormals();
      part(parent, water, g, dx, dy, dz);
    }
    for (let i = 0; i < 11; i++) {
      const x = (w * (i - 5)) / 12,
        t = 0.05 + 0.34 * Math.abs(Math.sin(i * 4));
      const point = (u: number) => [
        dx + x + 0.35 * Math.sin(i + u * 5),
        dy + h * (0.5 - u),
        dz + w * (0.12 * Math.sin(u * 3) + 0.14 * u ** 6 + 0.021),
      ];
      tube(
        parent,
        foam,
        w * (0.002 + 0.004 * (i % 3)),
        point(t),
        point(0.5),
        point(0.79),
        point(0.99),
      );
      if (layers > 1)
        oval(
          parent,
          foam,
          x,
          -h * 0.47 + Math.sin(i * 6.8),
          w * 0.17,
          1.9,
          1.2 + 0.6 * Math.sin(i),
          1.5,
        );
    }
  }
  if (name === "falling_rock") {
    crag(stone, 0, 0, 0, 8, 9, 7, 2);
    for (let i = 0; i < 5; i++)
      crag(stone, 4 * Math.cos(i * 1.3), 4 * Math.sin(i * 1.3), 3, 3, 4, 3, i);
    for (const s of sides)
      tube(
        p,
        light,
        0.18,
        [s * 4, 5, 3],
        [s * 2, 2, 6],
        [s * 3, 0, 6.5],
        [s, -3, 6],
        [0, -6, 3],
      );
  } else if (name === "waterfall_column") falls(joint(p, "flow"), 24, 64, 3);
  else if (name === "canyon_floor" || name === "canyon_wall") {
    const floor = name === "canyon_floor";
    if (!floor) {
      slab(cement, 0, 0, -3, 32, 32, 13);
      for (const x of [-13, 13])
        for (const y of [-12, 12]) bolt(p, x, y, 3.6, 0.9);
    } else {
      slab(stone, 0, -16, -1, 32, 28, 18);
      slab(stone, 0, -1.8, 0, 32, 3.6, 23);
    }
    for (let i = 0; i < 6; i++) {
      const x = -12 + i * 4.8 + Math.sin(i * 4);
      if (floor)
        k.shell(
          p,
          i % 3 ? stone : shale,
          x,
          -2,
          10.8,
          [
            [-3, 1.9],
            [2.4, 1.9],
            [3, -1],
            [1, -3.4],
            [-2, -2],
          ],
          3,
        );
      crag(
        stone,
        x,
        floor ? -16 : Math.sin(i) * 3,
        floor ? 8 : 4,
        3.8,
        11 + 2 * Math.sin(i * 3.7),
        4,
        i,
      );
      crag(
        i % 3 ? stone : shale,
        x,
        floor ? -4 : -9,
        floor ? 10 : 7,
        3.7,
        3,
        3,
        7 + i,
      );
      if (floor) crag(shale, x, -1.4, 10, 3, 1.3, 2, i);
    }
  } else if (name === "dam_bridge" || name === "moving_platform") {
    const lift = name === "moving_platform";
    slab(dark, 0, -2, 0, 32, 3, 22);
    slab(mat("gunmetal", 0x48505c, 0.74, 1), 0, -0.52, 0, 32, 0.96, 23);
    for (let i = -14; i < 16; i += 2) {
      slab(dark, i, -0.11, 0, 0.55, 0.22, 19);
      bolt(p, i, -1.8, 11, 0.44);
    }
    if (lift) {
      slab(brass, 0, -3.8, 0, 28, 1.5, 18);
      for (const s of sides) slab(light, s * 9, -2.7, 11, 4, 0.4, 0.4);
      for (const s of sides) {
        const j = joint(p, s > 0 ? "jetR" : "jetL", 9 * s, -4);
        form(j, dark, [
          [4, -4],
          [4.2, -3.6],
          [3, -1],
          [4, 1],
        ]);
        form(j, light, [
          [0, -4.4],
          [3.6, -4.4],
          [3.7, -4],
        ]);
        for (let i = 0; i < 3; i++)
          slab(brass, s * (10 + i * 2), -2, 11.25, 0.85, 2, 0.35, s * 0.48);
      }
    } else {
      slab(cement, 0, -4, 0, 32, 1.2, 18);
      for (const s of sides) {
        const z = s * 9;
        for (const y of [-5, -17]) slab(dark, 0, y, z, 32, 1.4, 3);
        for (const x of [-8, 8]) {
          for (const d of sides)
            slab(steel, x, -11, z + d * 0.6, 18, 1, 1, d * 0.69);
          slab(dark, x, -11, z + 1, 2.8, 2.8, 1);
          bolt(p, x, -11, z + 1.6, 0.48);
        }
        for (const x of [-14, 14]) {
          slab(cement, x, -16, z, 2, 28, 2);
          slab(steel, x, -16, z + s, 3, 28, 0.55);
          for (const y of [-3, -5, -17]) bolt(p, x, y, z + 1.45, 0.46);
        }
      }
    }
  } else {
    const arena = name === "boss_arena_act2";
    if (arena) {
      const gate = joint(p, "sluice0", 0, -29, -13);
      // Tapered retaining walls curve forward at both abutments.
      for (const s of sides) {
        for (let i = 0; i < 12; i++) {
          const t = (i + 0.5) / 12,
            x = s * (13 + 50 * t),
            z = -23 + 21 * t * t,
            y = 51 + 27 * t * t;
          part(
            p,
            cement,
            new T.BoxGeometry(4.5, y + 78, 10).rotateY(
              -s * Math.atan(0.84 * t),
            ),
            x,
            (y - 78) / 2,
            z,
          );
          slab(dark, x, y, z, 4.6, 3, 12, s * 0.8 * t);
          slab(steel, x, y + 4, z, 4.6, 0.65, 2, s * 0.8 * t);
          if (i % 4 === 0 || i === 11) {
            slab(cement, x, (y - 69) / 2, z + 4, 5, y + 87, 16);
            slab(dark, x, (y - 78) / 2, z + 12, 2, y + 78, 1);
            slab(brass, x, y + 9, z + 4, 5.5, 1, 16);
            slab(hot, x, y + 10, z + 9, 0.9, 0.8, 1);
          }
        }
        falls(gate, 11, 123, 1, s * 52, 15, 20);
      }
    } else {
      for (const [i, x] of [-54, 0, 54].entries()) {
        falls(joint(p, "sluice" + i, x, -29, -13), i === 1 ? 8 : 19, 96, 1);
      }
      for (const s of sides) {
        for (let i = 0; i < 11; i++) {
          const x = s * (24 + 12 * i),
            h = 38 + 6 * i + 21 * Math.sin(i * 1.7 + s);
          crag(i % 3 ? stone : cement, x, h - 104, -45 + i * 2, 25, h, 22, i);
          crag(stone, x, -75, -8, 19, 39 + 23 * Math.cos(i), 13, i + 6);
        }
        slab(dark, s * 102, 3, 0, 3, 32, 3);
        slab(steel, s * 102, 19, 0, 13, 1, 2);
        slab(brass, s * 102, 21, 0, 2, 4, 2);
        slab(hot, s * 102, 24, 0, 1, 1, 1);
      }
    }
  }
  fitEnvelope(k);
}
