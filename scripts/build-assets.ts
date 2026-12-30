import {
  Document,
  NodeIO,
  type Node,
  type Material,
} from "@gltf-transform/core";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PNG } from "pngjs";
import { mkdirSync } from "node:fs";
const dir = "public/assets/models";
mkdirSync(dir, { recursive: true });
const io = new NodeIO();
// Periodic weave, milled grooves and aggregate share a tangent-space height field per finish.
function bake(style: string) {
  const n = 256,
    h = new Float32Array(n * n),
    wear = new Float32Array(n * n);
  let seed = 732;
  const random = () =>
    ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216;
  const stone = style === "stone",
    copper = style === "copper",
    cloth = style === "cloth",
    skin = style === "skin";
  for (let i = 0; i < h.length; i++) {
    const x = i % 256,
      y = i >> 8,
      r = random() - 0.5;
    const clouds =
      Math.sin(x * 0.098 + Math.cos(y * 0.074) * 3) * Math.cos(y * 0.15) +
      Math.sin((x - y) * 0.37) * 0.35;
    const edge = Math.min(x, y, 255 - x, 255 - y);
    const grain = Math.sin(y * 2.4 + Math.sin(x * 0.043)) * 0.15;
    const pit = Math.max(0, 1 - edge / 12);
    wear[i] = stone
      ? pit
      : copper
        ? Math.min(1, 0.42 + clouds * 0.28 + r * 0.35 + pit * 0.48)
        : cloth
          ? 0.5 + 0.3 * Math.sin(x * 0.12 + y * 0.05)
          : skin
            ? 0.5 + r * 0.2
            : 0.5 + grain + r * 0.36;
    h[i] = stone
      ? clouds * 0.23 + r * 0.42 - pit * 2
      : copper
        ? clouds * 0.33 + r * 0.26 + pit * 0.55
        : cloth
          ? 0.19 * Math.sin((x + y) * 1.59) + r * 0.15 + wear[i]
          : skin
            ? r * 0.06
            : grain + r * 0.16 + (y % 67 === 0 ? 0.15 : 0);
  }
  const at = (i: number) => h[(i + 65536) % 65536];
  return ["albedo", "normal", "orm"].map((_, k) => {
    const p = new PNG({ width: n, height: n });
    for (let i = 0; i < h.length; i++) {
      const v = h[i],
        w = wear[i],
        dx = at(i - 1) - at(i + 1),
        dy = at(i - 256) - at(i + 256);
      const normal = new T.Vector3(dx, -dy, stone ? 0.54 : 1).normalize();
      const c = stone
        ? 201 + v * 76
        : copper
          ? 158 + w * 86 + v * 39
          : cloth
            ? 177 + v * 73
            : skin
              ? 241 + v * 130
              : 215 + v * 62;
      const ao = stone
        ? 222 + v * 87
        : copper
          ? 140 + w * 110
          : cloth
            ? 170 + w * 90
            : 209 + w * 44;
      const rough = stone
        ? 0.9 - 0.055 * Math.tanh(v * 3)
        : cloth
          ? 0.92 - 0.14 * w
          : skin
            ? 0.67 + v
            : copper
              ? 0.58 - 0.24 * w
              : 0.16 + 0.14 * w;
      const m = copper ? 0.76 + 0.12 * w : 0.92 + 0.06 * w;
      const channels =
        k === 0
          ? [c, c, c]
          : k === 1
            ? normal.toArray().map((a) => 128 + a * 127)
            : [ao, 255 * rough, 255 * m];
      p.data.set(
        [
          ...channels.map((a) => Math.min(255, Math.max(0, Math.round(a)))),
          255,
        ],
        i * 4,
      );
    }
    return PNG.sync.write(p, { colorType: 2 });
  });
}
const maps = new Map(
  ["cloth", "stone", "metal", "skin", "copper"].map((s) => [s, bake(s)]),
);
for (const name of [
  "ryu",
  "guard",
  "crawler",
  "container",
  "floor_deck",
  "steel_girder",
  "overhead_pipe",
  "copper_pipe",
  "valve",
  "bracket",
  "chamber",
  "wall_block",
  "lab_backdrop",
  "crt",
]) {
  const doc = new Document(),
    buf = doc.createBuffer(),
    root = doc.createNode("root");
  doc.createScene(name).addChild(root);
  const textures = new Map<string, ReturnType<Document["createTexture"]>[]>();
  function mat(
    id: string,
    color: number,
    m = 0.85,
    r = 0.27,
    style = "metal",
    glow = 0,
  ) {
    if (!textures.has(style))
      textures.set(
        style,
        maps.get(style)!.map((data, i) =>
          doc
            .createTexture(style + "_" + ["albedo", "normal", "ORM"][i])
            .setMimeType("image/png")
            .setImage(data),
        ),
      );
    const [a, n, o] = textures.get(style)!,
      c = new T.Color(color);
    return doc
      .createMaterial(id)
      .setBaseColorFactor([c.r, c.g, c.b, 1])
      .setMetallicFactor(m)
      .setRoughnessFactor(r)
      .setBaseColorTexture(a)
      .setNormalTexture(n)
      .setMetallicRoughnessTexture(o)
      .setOcclusionTexture(o)
      .setEmissiveFactor([c.r * glow, c.g * glow, c.b * glow]);
  }
  const steel = mat("chrome", 0xe7f5ff, 1, 1),
    dark = mat("graphite", 0x364257, 0.72, 1.6),
    brass = mat("bronze", 0xda9a52, 1, 1, "copper"),
    rust = mat("oxide", 0xb96439, 1, 1, "copper"),
    rock = mat("basalt", 0x455953, 0.04, 1, "stone"),
    red = name === "guard",
    cloth = mat("weave", red ? 0x961521 : 0x1752ed, 0, 1, "cloth"),
    armor = mat("lacquer", red ? 0xfe3020 : 0x173c95, 0.43, 0.32),
    light = mat("arc", 0x44faff, 0.1, 0.24, "metal", 1),
    pink = mat("plasma", 0xff1973, 0.15, 0.2, "metal", 1),
    hot = mat("ember", 0xff5111, 0.2, 0.3, "metal", 1);
  function joint(p: Node, id: string, x = 0, y = 0, z = 0) {
    const j = doc.createNode(id).setTranslation([x, y, z]);
    p.addChild(j);
    return j;
  }
  const parts = new Map<Node, Map<Material, T.BufferGeometry[]>>();
  function part(
    p: Node,
    m: Material,
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    a = 0,
    b = 0,
  ) {
    g.rotateX(b).rotateZ(a).translate(x, y, z);
    if (!parts.has(p)) parts.set(p, new Map());
    const group = parts.get(p)!;
    if (!group.has(m)) group.set(m, []);
    group.get(m)!.push(g.index ? g.toNonIndexed() : g);
  }
  function plate(
    p: Node,
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
    r = 0.45,
  ) {
    part(p, m, new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, a);
  }
  function lathe(
    p: Node,
    m: Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    t = r,
    a = 0,
    b = 0,
    s = 12,
  ) {
    part(p, m, new T.CylinderGeometry(t, r, h, s), x, y, z, a, b);
  }
  const sides = [-1, 1],
    half = Math.PI / 2;
  function bolt(p: Node, x: number, y: number, z: number, r = 0.58) {
    lathe(p, steel, x, y, z, r, 0.6, r * 0.85, 0, half, 6);
  }
  if (red || name === "ryu") {
    const hip = joint(root, "pelvis", 0, -1),
      body = joint(hip, "torso"),
      head = joint(body, "head", 0.65, 12);
    lathe(hip, cloth, 0, 0, 0, 3, 4, 3.8);
    lathe(body, cloth, 0, 5, 0, 3, 9, 4.1);
    if (red) lathe(body, armor, 0, 5.8, 0, 3.8, 6, 5.1);
    else lathe(body, cloth, 0, 5.65, 0, 3.15, 6.8, 4.42);
    lathe(body, dark, 0, 1, 0, 3.9, 1.7);
    plate(body, brass, 3.6, 1, 1, 1, 1.6, 2);
    plate(body, dark, -0.5, 6, 4.2, 1.3, 10, 0.55, 0.63);
    if (!red) {
      plate(body, dark, -5, 5, -2, 1.6, 26, 1.5, 0.44);
      plate(body, brass, -8.6, 12.5, -2, 1.9, 0.7, 1.8, 0.44);
    }
    function oval(
      p: Node,
      m: Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      angle = 0,
    ) {
      part(
        p,
        m,
        new T.SphereGeometry(1, 20, 14).scale(w, h, d),
        x,
        y,
        z,
        angle,
      );
    }
    function ribbon(p: Node, len: number, wide: number, offset: number) {
      const path = new T.CatmullRomCurve3([
        new T.Vector3(0, 0, 0),
        new T.Vector3(-len * 0.55, offset + 0.6, 0.6),
        new T.Vector3(-len, offset, 0),
      ]);
      part(
        p,
        cloth,
        new T.TubeGeometry(path, 14, wide, 8, false).scale(1, 1, 0.36),
        0,
        0,
        0,
      );
    }
    const leather = mat("harness", 0x231e26, 0.08, 0.64),
      skin = mat("skin", 0xffac77, 0, 1, "skin"),
      ink = mat("carbon", 0x10111b, 0.1, 0.56);
    for (const s of sides) {
      oval(body, red ? armor : cloth, 1, 7, s * 1.87, 3.45, 2.62, 2.48, -0.2);
      plate(body, leather, 0, 5.6, s * 4, 1.18, 10, 0.65, 0.61);
      plate(body, leather, 0, 5.6, s * 4.1, 1.06, 10, 0.62, -0.61);
      plate(body, brass, 0.6, 5, s * 4.55, 1.4, 1.4, 0.32, 0.59);
      if (red)
        for (let i = 0; i < 3; i++)
          plate(
            body,
            dark,
            2.4 - i * 1.55,
            4,
            s * 4.45,
            1.42,
            3.3,
            0.88,
            -0.15,
          );
    }
    if (red) {
      oval(head, dark, 0, 0.5, 0, 3.95, 4.22, 3.68);
      plate(head, armor, -0.7, 2, 0, 7.6, 4.6, 7.9, 0.13, 2);
      plate(head, dark, 1.2, 3.8, 0, 7, 1.28, 2, -0.25);
      plate(head, ink, 2, 0.1, 0, 4.3, 2.7, 7.4, -0.16, 0.8);
      for (const s of sides) {
        plate(head, armor, -1, -0.6, s * 3.25, 3.6, 5.4, 1.85, 0.26);
        plate(
          head,
          mat("visor" + s, 0x9e1016, 0.54, 0.32, "metal", 0.36),
          2.64,
          0.56,
          s * 3.69,
          3.2,
          0.46,
          0.3,
          -0.19,
        );
        plate(head, dark, 2, -1.7, s * 2.6, 4.5, 2.78, 2, 0.34);
        for (let i = 0; i < 3; i++)
          plate(
            head,
            ink,
            1.4 + i * 0.75,
            -1.7,
            s * 3.65,
            0.33,
            1.54,
            0.16,
            -0.4,
          );
        bolt(head, -1, 0, s * 4.18, 0.84);
      }
    } else {
      oval(head, cloth, -0.32, 0.4, 0, 3.24, 3.69, 3.07);
      oval(head, skin, 1.18, 0.48, 0, 2.44, 1.32, 2.84);
      oval(head, skin, 3.23, 0.18, 0, 0.65, 0.78, 0.6);
      oval(head, armor, 0.75, -1.14, 0, 3.04, 1.69, 2.98, 0.17);
      lathe(head, cloth, 0, 1.98, 0, 3.46, 1.2, 3.1);
      for (const s of sides) {
        plate(head, steel, 2.02, 1.97, s * 2.18, 2.7, 1, 0.42, -0.1);
        bolt(head, 1, 1.99, s * 2.49, 0.22);
        oval(head, ink, 2.23, 0.87, s * 2.46, 1.06, 0.17, 0.29, -0.31);
        oval(head, skin, 1.96, 0.47, s * 2.38, 0.99, 0.45, 0.39);
        oval(head, steel, 2.11, 0.46, s * 2.73, 0.66, 0.18, 0.12, -0.22);
        oval(head, ink, 2.36, 0.42, s * 2.81, 0.21, 0.22, 0.1);
        oval(head, light, 2.42, 0.49, s * 2.9, 0.054, 0.048, 0.04);
      }
      plate(head, steel, 3.29, 1.94, 0, 0.38, 1.13, 3.98, -0.12);
      plate(head, brass, 3.56, 1.98, 0, 0.24, 0.72, 0.72);
      lathe(body, cloth, 0, 9.35, 0, 3.7, 1.7, 3.27);
      const tail = joint(body, "scarfTail1", -3, 9),
        end = joint(tail, "scarfTail2", -7, 0);
      ribbon(tail, 7, 0.9, 0);
      ribbon(end, 10, 0.75, 1.18);
      ribbon(end, 7, 0.5, -1.66);
    }
    for (const s of sides) {
      const side = s > 0 ? "R" : "L",
        arm = joint(body, "arm" + side, 0, 8, s * 4.5),
        elbow = joint(arm, "forearm" + side, 0, -6),
        leg = joint(hip, "leg" + side, 0, 0, s * 1.85),
        knee = joint(leg, "shin" + side, 0, -8);
      if (red) {
        lathe(arm, cloth, 0, -3, 0, 1.75, 6, 2.25);
        plate(arm, dark, 0, -0.6, 0, s > 0 ? 6.35 : 4.75, 4.2, 5.5, 0.13, 1.34);
        plate(arm, armor, 0.1, 0.72, 0, 5.6, 1.58, 5.9, 0.13);
        bolt(arm, 0, -1, s * 2.8, 0.72);
      } else {
        // One continuous profile from the elbow cuff to the deltoid.
        const profile = new T.SplineCurve(
          [
            [1.29, -6],
            [1.44, -5.1],
            [1.73, -3.65],
            [1.65, -2.24],
            [1.99, -0.86],
            [1.96, 0.32],
            [1.54, 1.13],
            [0.78, 1.52],
            [0, 1.6],
          ].map(([r, y]) => new T.Vector2(r, y)),
        );
        const upper = new T.LatheGeometry(profile.getPoints(40), 28);
        const vertices = upper.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
          const x = vertices.getX(i),
            y = vertices.getY(i),
            z = vertices.getZ(i);
          const flex = Math.exp(-((y + 3.45) ** 2) / 2.4);
          vertices.setXYZ(
            i,
            x + Math.max(x, 0) * flex * 0.22,
            y + x * 0.15,
            z * 0.92,
          );
        }
        upper.computeVertexNormals();
        part(arm, skin, upper, 0, 0, 0);
        lathe(arm, cloth, 0, -5.78, 0, 1.64, 0.96, 1.7);
        for (let i = 0; i < 3; i++)
          lathe(
            knee,
            cloth,
            0,
            -2 - i * 1.58,
            0,
            1.94 - i * 0.09,
            0.69,
            2 - i * 0.09,
            0.14,
          );
      }
      lathe(elbow, dark, 0, -2.65, 0, 1.22, 5.9, 1.82);
      plate(elbow, steel, 0.4, -2, s * 1.3, 2.4, 3.4, 0.65);
      plate(elbow, cloth, 0, -5.7, 0, 3.2, 3.4, 3, 0, 1);
      lathe(elbow, brass, 0, -4.3, 0, 1.5, 0.66);
      lathe(leg, cloth, 0, -4, 0, 1.78, 8, 2.48);
      plate(knee, armor, 0.85, 0, 0, 3.65, 3.6, 4, 0, 1);
      lathe(knee, dark, 0, -4, 0, 1.4, 8, 2);
      plate(knee, steel, 1.46, -3, 0, 1, 5.55, 2.65, -0.09);
      for (const y of [-1.7, -5.4]) lathe(knee, armor, 0, y, 0, 2, 0.75);
      plate(knee, dark, 1, -8, 0, 5.9, 3, 3.8, 0, 1);
      plate(knee, armor, 1, -9.3, 0, 6, 0.7, 3.9);
      if (s === 1) {
        const grip = joint(elbow, "swordPivot", 0, -6),
          blade = joint(grip, "katanaBlade", 3);
        lathe(grip, dark, -0.5, 0, 0, 0.62, 7, 0.62, half);
        for (let i = -4; i < 3; i++)
          lathe(grip, brass, i, 0, 0, 0.68, 0.25, 0.68, half);
        lathe(grip, brass, 2.9, 0, 0, 2.15, 0.68, 2.15, half);
        const shape = new T.Shape();
        shape.moveTo(0, -0.7);
        shape.quadraticCurveTo(16, -0.7, 21, 1.7);
        shape.quadraticCurveTo(15, 0.6, 0, 0.6);
        shape.closePath();
        part(
          blade,
          steel,
          new T.ExtrudeGeometry(shape, {
            depth: 0.22,
            bevelThickness: 0.12,
            bevelSize: 0.09,
            bevelSegments: 1,
          }),
          0,
          0,
          0,
        );
        if (red) blade.setScale([0.86, 2.45, 1.6]);
        for (const z of [-0.14, 0.36])
          plate(blade, dark, 7, 0.17, z, 13.65, 0.15, 0.1, 0.027);
      }
    }
  } else if (name === "crawler") {
    plate(root, dark, 0, 0, 0, 15, 7, 10, 0, 2);
    for (let i = -1; i <= 1; i++)
      plate(root, rust, i * 4, 2, 0, 3.7, 5, 11, i * -0.18, 1);
    plate(root, dark, 7, 0, 0, 5, 5, 8);
    for (const s of sides) {
      bolt(root, 6, 0, s * 4.6, 1.7);
      lathe(root, pink, 6, 0, s * 5.38, 0.83, 0.46, 0.72, 0, half);
      bolt(root, 6.25, 0.26, s * 5.62, 0.29);
      lathe(root, hot, 6, 0, s * 5, 1.2, 0.5, 1, 0, half);
      plate(root, steel, 10, -2, s * 3, 6, 1.5, 2, -0.5);
      plate(root, brass, 13, -2, s * 3, 1.5, 4, 2, -0.4);
      for (const t of sides) {
        const l = joint(root, "foot" + s + "_" + t, t * 4, 0, s * 4),
          k = joint(l, "piston" + s + "_" + t, t * 6, 2);
        plate(l, steel, t * 3, 1, 0, 7, 2, 2, t * 0.32);
        plate(l, rust, t * 3, 1, s, 4.66, 2.55, 1.2, t * 0.32);
        plate(k, brass, t, -5, s, 2.66, 1.2, 1.1, t * 0.25);
        bolt(k, 0, 0, s, 1.25);
        plate(k, dark, t, -4, 0, 2.4, 8, 2.4, t * 0.25);
        plate(k, steel, t * 2.4, -9, 0, 1.25, 6, 1.25, t * 0.25);
      }
    }
  } else if (name === "container") {
    const core = mat("hotCore", 0xffbbeb, 0, 1, "skin", 1);
    lathe(root, pink, 0, 0, 0, 5, 10, 5, 0, 0, 8);
    for (let i = -3; i <= 3; i++)
      lathe(
        root,
        Math.abs(i) < 2 ? core : pink,
        0,
        i,
        0,
        5.9 - 0.1 * i * i,
        1,
        5.9 - 0.1 * i * i,
        0,
        0,
        8,
      );
    const ring = joint(root, "runes");
    part(ring, brass, new T.TorusGeometry(8, 0.58, 6, 16), 0, 0, 0);
    for (let i = 0; i < 12; i++)
      plate(
        ring,
        light,
        8 * Math.cos(i * 0.524),
        8 * Math.sin(i * 0.524),
        0.5,
        0.7,
        1.45,
        0.5,
        i * 0.524,
      );
    for (const s of sides) {
      lathe(root, brass, 0, s * 5, 0, 6, 1.6, 5.7, 0, 0, 8);
      lathe(root, light, 0, s * 3.6, 0, 5.1, 0.65);
    }
    plate(root, light, 0, 0, 5, 3, 3, 1, 0.785);
  } else if (name === "floor_deck") {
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
    plate(root, rust, 0, 0, 3, 6, 6, 1, 0.785);
    bolt(root, 0, 0, 4, 1.2);
  } else if (name === "overhead_pipe") {
    lathe(root, steel, 0, 0, 0, 3.5, 32, 3.5, half);
    for (const x of [-12, -9]) {
      lathe(root, dark, x, 0, 0, 4.6, 1.6, 4.6, half);
      bolt(root, x, 0, 4.7);
    }
    plate(root, brass, -10.5, 0, 4, 1.6, 8, 1);
  } else if (name === "copper_pipe") {
    lathe(root, rust, 0, 0, 0, 3.15, 32, 3.15, half);
    for (const x of [-13, -10]) {
      lathe(root, brass, x, 0, 0, 3.94, 1.25, 3.94, half);
      bolt(root, x, 0, 3.9);
    }
  } else if (name === "valve") {
    lathe(root, rust, 0, 0, 0, 5, 16, 5);
    lathe(root, brass, 0, 0, 3, 6, 4, 6, 0, half);
    part(root, rust, new T.TorusGeometry(6.55, 0.88, 8, 20), 0, 0, 6);
    for (let i = 0; i < 3; i++) plate(root, dark, 0, 0, 6, 13, 1, 1, i * 1.047);
    bolt(root, 0, 0, 7, 1.9);
  } else if (name === "bracket") {
    plate(root, dark, 0, 1, 0, 7.7, 6, 5);
    plate(root, brass, 0, 2, 2.6, 7.8, 2, 1);
    bolt(root, 0, 0, 3, 1);
  } else if (name === "chamber") {
    plate(root, dark, 0, 0, 0, 8, 8, 6);
    for (const s of sides) plate(root, steel, s * 3.4, 0, 3, 0.69, 8, 1);
    plate(root, inkFrame(), 0, 0, 3, 4, 6, 0.66);
    function inkFrame() {
      return mat("rail", 0x17252e, 0.5, 2);
    }
    bolt(root, 0, 2, 3.6);
  } else if (name === "wall_block") {
    plate(root, rock, 0, 0, 0, 15.94, 7.93, 5, 0, 0.44);
  } else if (name === "lab_backdrop") {
    const city = joint(root, "windows", 0, 0, -28),
      wire = joint(root, "fence"),
      duct = joint(root, "ducts", 0, 0, -14);
    const dusk = mat("night", 0x112037, 0.25, 2),
      mesh = mat("wire", 0x928343, 0.83, 1, "copper"),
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
    for (const s of sides)
      for (let i = -168; i <= 168; i += 16)
        plate(wire, mesh, i, 0, s * 0.25, 0.63, 315, 0.5, s * 0.785);
  } else {
    plate(root, dark, 0, 0, -13, 233, 218, 26, 0, 10);
    for (const s of sides) {
      plate(root, steel, s * 109, 3, 0, 2, 187, 2);
      plate(root, brass, 0, s * 98 + 3, 0, 206, 1, 2);
      for (const t of sides) bolt(root, s * 108, t * 99, 1, 1.6);
    }
    for (let i = 0; i < 22; i++)
      plate(root, rock, -93 + i * 4, -101, 1, 2, 6, 1);
    plate(root, light, 87, -101, 1, 10, 2, 1);
  }
  for (const [node, group] of parts) {
    const mesh = doc.createMesh(node.getName());
    node.setMesh(mesh);
    for (const [material, geos] of group) {
      const g = mergeVertices(mergeGeometries(geos));
      const prim = doc.createPrimitive().setMaterial(material);
      for (const [attr, id] of [
        ["position", "POSITION"],
        ["normal", "NORMAL"],
        ["uv", "TEXCOORD_0"],
      ]) {
        const a = g.getAttribute(attr);
        prim.setAttribute(
          id,
          doc
            .createAccessor()
            .setType(attr === "uv" ? "VEC2" : "VEC3")
            .setArray(new Float32Array(a.array))
            .setBuffer(buf),
        );
      }
      prim.setIndices(
        doc
          .createAccessor()
          .setType("SCALAR")
          .setArray(new Uint32Array(g.index!.array))
          .setBuffer(buf),
      );
      mesh.addPrimitive(prim);
    }
  }
  for (const m of doc.getRoot().listMaterials())
    if (!m.listParents().some((p) => p.propertyType === "Primitive"))
      m.dispose();
  for (const t of doc.getRoot().listTextures())
    if (!t.listParents().some((p) => p.propertyType === "Material"))
      t.dispose();
  const path = dir + "/" + name + ".glb";
  await io.write(path, doc);
  const check = (await io.read(path)).getRoot();
  console.log(
    name,
    (await import("node:fs")).statSync(path).size,
    check
      .listNodes()
      .map((n) => n.getName())
      .join(","),
    check
      .listTextures()
      .map((t) => t.getName())
      .join(","),
  );
}
