import { Document, type Node, type Material } from "@gltf-transform/core";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { palette } from "./materials";
export type Kit = ReturnType<typeof workshop>;
export function workshop(name: string) {
  const doc = new Document(),
    buf = doc.createBuffer(),
    root = doc.createNode("root");
  doc.createScene(name).addChild(root);

  const materials = palette(doc, name),
    { steel } = materials;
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

  function oval(
    p: Node,
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    part(p, m, new T.SphereGeometry(1, 16, 10).scale(w, h, d), x, y, z, a);
  }
  function shell(
    p: Node,
    m: Material,
    x: number,
    y: number,
    z: number,
    points: number[][],
    depth: number,
    a = 0,
    bevel = 0.09,
  ) {
    const path = new T.Shape(points.map(([u, v]) => new T.Vector2(u, v)));
    const g = new T.ExtrudeGeometry(path, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    }).translate(0, 0, -depth / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) / 8, uv.getY(i) / 8);
    part(p, m, g, x, y, z, a);
  }
  function tube(p: Node, m: Material, r: number, ...points: number[][]) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    part(
      p,
      m,
      new T.TubeGeometry(
        curve,
        points.length === 2 ? 1 : points.length * 3,
        r,
        7,
      ),
      0,
      0,
      0,
    );
  }
  // Fourth component is the local radius at each Catmull-Rom control point.
  function tendon(p: Node, m: Material, ...points: number[][]) {
    const path = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    const miniature = name === "chamber",
      steps = (points.length - 1) * (miniature ? 3 : 5),
      segments = miniature ? 6 : 9,
      g = new T.TubeGeometry(path, steps, 1, segments);
    const v = g.attributes.position,
      normal = g.attributes.normal;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        t = path.getUtoTmapping(u, 0),
        f = t * (points.length - 1),
        k = Math.min(points.length - 2, Math.floor(f));
      const radius = T.MathUtils.lerp(points[k][3], points[k + 1][3], f - k),
        c = path.getPoint(t);
      for (let j = 0; j <= segments; j++) {
        const a = i * (segments + 1) + j;
        v.setXYZ(
          a,
          c.x + radius * normal.getX(a),
          c.y + radius * normal.getY(a),
          c.z + radius * normal.getZ(a),
        );
      }
    }
    g.computeVertexNormals();
    part(p, m, g, 0, 0, 0);
  }
  function form(
    p: Node,
    m: Material,
    profile: number[][],
    x = 0,
    y = 0,
    z = 0,
    depth = 1,
    a = 0,
  ) {
    const g = new T.LatheGeometry(
      profile.map(([r, v]) => new T.Vector2(r, v)),
      20,
    ).scale(1, 1, depth);
    part(p, m, g, x, y, z, a);
  }
  function ring(
    p: Node,
    m: Material,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    b = 0,
  ) {
    part(p, m, new T.TorusGeometry(r, t, 6, 28), x, y, z, 0, b);
  }
  return {
    name,
    doc,
    buf,
    root,
    joint,
    parts,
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
    tendon,
    ...materials,
  };
}
