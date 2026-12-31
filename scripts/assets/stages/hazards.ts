import { blacken } from "../diver";
import * as T from "three";
import type { Kit } from "../geometry";

export const dimensions: Record<string, number[]> = {
  desert_floor: [32, 30, 24.5],
  cavern_floor: [32, 30, 24.5],
  cavern_wall: [32, 32, 19.5],
  spikes: [16, 16, 14],
  spike_ball: [16, 16, 16],
  sand_trap: [16, 16, 14],
  lava_geyser: [16, 24, 14],
};

// Bake the bounds into vertices and pivot offsets, leaving all scales at unity.
// This workshop uses translation-only joints, directly under root.
function fit({ name, root, parts }: Kit) {
  const box = new T.Box3();
  for (const [node, groups] of parts) {
    const delta = new T.Vector3(...node.getTranslation());
    for (const gs of groups.values())
      for (const g of gs) {
        g.computeBoundingBox();
        box.union(g.boundingBox!.clone().translate(delta));
      }
  }
  const scale = new T.Vector3(...dimensions[name]).divide(
    box.getSize(new T.Vector3()),
  );
  const offset = box.getCenter(new T.Vector3()).negate().multiply(scale);
  if (name.endsWith("_floor")) offset.y = -box.max.y * scale.y;
  if (name === "spikes") offset.y = -box.min.y * scale.y;
  for (const [node, groups] of parts) {
    if (node !== root)
      node.setTranslation(
        new T.Vector3(...node.getTranslation()).multiply(scale).toArray(),
      );
    for (const gs of groups.values())
      for (const g of gs)
        g.scale(...scale.toArray()).translate(...offset.toArray());
  }
}

function geology(k: Kit) {
  const { name, root, mat, part, tube } = k;
  const sand = name === "desert_floor",
    wall = name === "cavern_wall";
  const layers = (
    sand
      ? [0x765046, 0x493333, 0x362735, 0x211923]
      : [0x3a3237, 0x25202a, 0x17161d, 0x100f17]
  ).map((c, i) =>
    mat("stratum" + i, c, 0.04, 1, sand ? "sandstone" : "basaltAsh"),
  );
  const lava = mat("rift", 0xe71c06, 0.1, 0.8, "energy", 0.55);
  // Sweep a continuous cross-section with recessed bedding planes along the tile.
  const levels = sand
    ? [0, 1.1, 2, 2.4, 5, 6, 9, 10, 10.6, 14, 18, 19, 22, 23, 26, 30]
    : [0, 1, 3, 4, 9, 14, 16, 22, 29, 30];
  const rows = levels.map((y, i) =>
    Array.from({ length: 17 }, (_, j) => {
      const x = j * 2 - 16 + (j && j < 16 ? 0.74 * Math.sin(i * 5 + j * 8) : 0),
        t = (Math.PI * j) / 8;
      const dy =
        i === 0 || y === 30
          ? 0
          : Math.min(1, y / 4, (30 - y) / 4) *
            (Math.sin(t) * 1.2 + Math.sin(3 * t + i * 0.14) * 0.45);
      const depth =
        (sand ? 10 : !wall && i < 3 ? 12 : 7) +
        (i % 4 === 2 ? -1.9 : 0) +
        0.72 * Math.cos(3 * t - i * 0.5) +
        0.41 * Math.sin(7 * t + i);
      return new T.Vector3(x, -y + dy, depth);
    }),
  );
  function face(
    index: number,
    a: T.Vector3,
    b: T.Vector3,
    c: T.Vector3,
    d: T.Vector3,
  ) {
    const g = new T.BufferGeometry(),
      v = [a, b, c, a, c, d];
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        v.flatMap((p) => p.toArray()),
        3,
      ),
    );
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        v.flatMap((p) => [
          (a.x === c.x ? p.z : p.x) / 64,
          (a.y === c.y ? p.z : p.y) / 64,
        ]),
        2,
      ),
    );
    g.computeVertexNormals();
    part(root, layers[index], g, 0, 0, 0);
  }
  const back = (p: T.Vector3) => new T.Vector3(p.x, p.y, -11);
  for (let i = 1; i < rows.length; i++) {
    const top = rows[i - 1],
      bottom = rows[i];
    for (let j = 0; j < 16; j++) {
      const a = top[j],
        b = bottom[j],
        c = bottom[j + 1],
        d = top[j + 1];
      face([0, 1, 3, 1, 2, 1, 0, 3, 2, 1, 3, 1, 2, 1, 2][i - 1], a, b, c, d);
      if (i === 1) face(0, a, d, back(d), back(a));
      if (i === rows.length - 1) face(3, c, b, back(b), back(c));
      if (!j) face(sand ? i % 3 : 2, back(a), back(b), b, a);
      if (j === 15) face(sand ? i % 3 : 2, d, c, back(c), back(d));
    }
  }
  const last = rows.at(-1)!;
  face(3, back(rows[0][16]), back(last[16]), back(last[0]), back(rows[0][0]));
  if (sand) {
    for (const [x, y, w] of [
      [-10, -7, 6],
      [3, -13, 9],
      [12, -23, 4],
      [-7, -26, 7],
    ])
      k.shell(
        root,
        layers[2],
        x,
        y,
        10,
        [
          [-w, 0],
          [w * 0.6, 2],
          [w, -1],
          [-w * 0.5, -3],
        ],
        2.6,
      );
    return;
  }
  // Columnar joints with incandescent seams exposed between broken facets.
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 4.45,
      z = 8 + Math.cos(i * 3),
      start = wall ? -0.4 : -3.1;
    const split = wall ? 10 + 5 * Math.sin(i * 4) : 17 + 6 * Math.cos(i * 3.5);
    for (const [a, b] of [
      [start, -split],
      [-split - 0.2, -29.8],
    ]) {
      const g = new T.DodecahedronGeometry(1),
        v = g.attributes.position;
      for (let j = 0; j < v.count; j++) {
        const u = v.getX(j),
          h = v.getY(j),
          w = v.getZ(j);
        v.setXYZ(
          j,
          Math.max(
            -16,
            Math.min(16, x + u * 3.3 + (1.4 + 1.25 * Math.sin(i * 7)) * h),
          ),
          (a + b) / 2 + (a - b) * 0.52 * h,
          z + w * 3.7 + u * 0.7,
        );
      }
      g.computeVertexNormals();
      part(root, layers[(i + (a === start ? 0 : 1)) % 3], g, 0, 0, 0);
    }
    if (i === 1 || i === 4) {
      const y = -split;
      const seam = [
        [x - 2.7, y + 3, 8.8],
        [x - 1.8, y + 0.3, z + 1.6],
        [x + 0.35, y - 0.45, z + 2.5],
        [x + 1.8, y + 0.8, z + 1.9],
        [x + 2.5, y, 8.8],
      ];
      for (let n = 1; n < seam.length; n++)
        tube(root, lava, 0.15, seam[n - 1], seam[n]);
      tube(
        root,
        lava,
        0.1,
        seam[2],
        [x - 0.7, y - 2, z + 3.1],
        [x + 1, y - 4, z + 3.3],
        [x, y - 8, z + 2],
      );
    }
  }
}

function steelwork(k: Kit) {
  const { root, name, part, mat, dark, brass, hot, ring, bolt, shell, tube } =
    k;
  const blue = mat("obsidian", 0x262431, 0.83, 0.87),
    edge = mat("honedSteel", 0x716675, 0.9, 0.84),
    red = mat("heatEdge", 0xee2307, 0.28, 0.82, "energy", 0.5);
  if (name === "spikes") {
    shell(
      root,
      dark,
      0,
      0,
      0,
      [
        [-8, 0],
        [-8, 1],
        [-7, 2],
        [7, 2],
        [8, 1],
        [8, 0],
      ],
      14,
    );
    for (const x of [-6, -2, 2, 6]) bolt(root, x, 1, 7, 0.42);
    for (const z of [-3, 3])
      for (const x of [-5, 0, 5]) {
        const h = 14 - Math.abs(x) * 0.47 + 1.7 * Math.sin(x + z),
          s = Math.sign(x);
        const g = new T.LatheGeometry(
          [
            [2.4, 0],
            [2.45, 0.7],
            [2, 1],
            [1.15, h * 0.48],
            [0.03, h],
          ].map(([a, b]) => new T.Vector2(a, b)),
          6,
        );
        const v = g.attributes.position;
        for (let i = 0; i < v.count; i++)
          v.setX(i, v.getX(i) + s * (v.getY(i) / h) ** 2);
        const facets = g.toNonIndexed();
        facets.computeVertexNormals();
        part(root, blue, facets, x, 2, z);
        ring(root, brass, x, 2.9, z, 2, 0.17, k.half);
        for (const side of [-1, 1]) {
          const path = [
            [x, 3, z + side * 2],
            [x + s * 0.23, 2 + h * 0.48, z + side * 1.15],
            [x + s, 2 + h, z],
          ];
          tube(root, red, 0.095, ...path);
          tube(
            root,
            edge,
            0.07,
            [x + 1.76, 3, z + side],
            [x + 1 + s * 0.23, 2 + h * 0.48, z + side * 0.575],
            path[2],
          );
        }
      }
    return;
  }
  const hub = k.joint(root, "wheel");
  part(hub, hot, new T.IcosahedronGeometry(4.72, 2), 0, 0, 0);
  const hull = new T.IcosahedronGeometry(5, 1),
    v = hull.attributes.position;
  for (let i = 0; i < v.count; i += 3) {
    const tri = [0, 1, 2].map((j) =>
      new T.Vector3().fromBufferAttribute(v, i + j),
    );
    const center = tri
      .reduce((a, b) => a.add(b), new T.Vector3())
      .divideScalar(3);
    tri.forEach((p, j) => v.setXYZ(i + j, ...p.lerp(center, 0.15).toArray()));
  }
  hull.computeVertexNormals();
  part(hub, dark, hull, 0, 0, 0);
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const axis = new T.Vector3(x, y, z);
        if (!axis.length() || axis.lengthSq() === 3) continue;
        const q = new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          axis.normalize(),
        );
        for (const [m, profile] of [
          [
            blue,
            [
              [1.4, 4.4],
              [1.45, 4.9],
              [1, 5.35],
              [0, 5.35],
            ],
          ],
          [
            edge,
            [
              [1, 5.3],
              [1.06, 5.7],
              [0.04, 8],
            ],
          ],
          [
            hot,
            [
              [1.45, 4.94],
              [1.27, 5.12],
            ],
          ],
        ] as const) {
          const g = new T.LatheGeometry(
            profile.map(([a, b]) => new T.Vector2(a, b)),
            8,
          )
            .applyQuaternion(q)
            .toNonIndexed();
          g.computeVertexNormals();
          part(hub, m, g, 0, 0, 0);
        }
      }
}

function burrow(k: Kit) {
  const {
    root,
    joint,
    mat,
    oval,
    form,
    shell,
    tube,
    brass,
    hot,
    dark,
    sides,
    ring,
  } = k;
  const chitin = mat("carapace", 0x302330, 0.48, 1, "lacquer"),
    bone = mat("ivory", 0x988482, 0.18, 1),
    eye = mat("ocellus", 0xff0a20, 0.1, 0.5, "energy", 1);
  const head = joint(root, "carapace", 0, -3);
  form(
    root,
    mat("dune", 0x573c37, 0, 1, "sandstone"),
    [
      [0, -8],
      [8, -8],
      [7, -7],
      [5, -6],
      [3, -6.5],
      [0, -7],
    ],
    0,
    0,
    0,
    0.875,
  );
  oval(head, dark, 0, 0, 0, 5, 4.2, 4.8);
  for (let i = 0; i < 3; i++) {
    const r = 5 - i * 0.45;
    form(
      head,
      chitin,
      [
        [r - 0.7, -1],
        [r, 0.1],
        [r - 0.4, 0.6],
        [r - 1, 1],
        [0, 1.2],
      ],
      0,
      i * 1.45 - 1.4,
      0,
      0.94,
    );
  }
  for (const s of sides) {
    const jaw = joint(root, s > 0 ? "jawR" : "jawL", s * 4, -3);
    const profile = [
      [0, -2],
      [2, 0],
      [3.5, 4],
      [3, 8],
      [1, 10],
      [-2, 11],
      [0.8, 8],
      [0.4, 5],
      [-1, 1],
    ];
    shell(
      jaw,
      chitin,
      0,
      0,
      0,
      profile.map(([x, y]) => [s * x, y]),
      3.3,
      0,
      0.2,
    );
    for (const z of sides) {
      tube(
        jaw,
        brass,
        0.2,
        [0, 0, z * 1.9],
        [s * 2.6, 4, z * 1.9],
        [s * 2, 8, z * 1.9],
        [-s, 10.5, z * 1.9],
      );
      for (let i = 0; i < 3; i++) {
        const x = s * (1 + i * 0.96),
          y = 1.45 - i * 0.48;
        oval(head, dark, x, y, z * 3.8, 1, 0.96, 0.87);
        oval(head, eye, x, y, z * 4.24, 0.72 - i * 0.12, 0.65 - i * 0.1, 0.67);
      }
    }
    for (let i = 0; i < 4; i++)
      shell(
        jaw,
        bone,
        s * 0.85,
        i * 1.6 + 3,
        0,
        [
          [s * 0.55, 0],
          [-s * 1.5, 1.55],
          [s * 0.7, 1.1],
        ],
        1.35,
      );
    for (let i = 0; i < 3; i++) {
      const x = s * (3 + i);
      k.tendon(
        head,
        brass,
        [x * 0.6, -1, 2, 1],
        [x, -1, 4.4, 0.67],
        [x * 1.28, -4, 4, 0.04],
      );
    }
    ring(jaw, brass, 0, 0, 2, 1, 0.19);
    oval(jaw, hot, 0, 0, 2, 0.7, 0.7, 0.36);
  }
}

function plume(k: Kit) {
  const { root, joint, mat, tendon, oval } = k;
  const glow = mat("magmaHeart", 0xff940c, 0, 0.68, "energy", 1),
    crust = mat("scoria", 0x381416, 0.12, 1, "energy", 0.56),
    fire = mat("liquidFire", 0xff3602, 0, 1, "energy", 1);
  const swirl = joint(root, "swirl");
  tendon(
    root,
    glow,
    [0, -12, 0, 3],
    [1, -6, 0, 3.8],
    [-1, 0, 1, 2.9],
    [1, 6, 0, 2],
    [0, 12, 0, 0.04],
  );
  for (let i = 0; i < 9; i++) {
    const path = [];
    for (let j = 0; j <= 5; j++) {
      const t = j / 5,
        a = (i * 2 * Math.PI) / 9 + t * (1.3 + Math.sin(i * 3)),
        r = 4.2 + Math.sin(i + 3 * t) * 1.2 - t * 1.4;
      path.push([
        Math.sin(a) * r,
        -12 + t * (19 + 4 * Math.sin(i * 2)),
        Math.cos(a) * r,
        j === 5 ? 0.025 : 2.15 - 1.25 * t,
      ]);
    }
    tendon(swirl, i % 3 ? crust : fire, ...path);
    if (i % 2 === 0)
      tendon(
        swirl,
        glow,
        ...path.map(([x, y, z, r]) => [x * 1.37, y, z * 1.37, r * 0.27]),
      );
    const [x, y, z] = path[5];
    k.shell(
      swirl,
      crust,
      x,
      y - 4,
      z,
      [
        [0, -4],
        [2, -2],
        [1, 3],
        [-1, 0],
      ],
      1.2,
      i * 0.64,
    );
    oval(swirl, fire, x * 1.3, y + 1.4, z * 1.3, 0.48, 0.96, 0.5, -0.26);
  }
  for (const s of k.sides)
    tendon(
      swirl,
      fire,
      [s * 3, -12, 0, 2],
      [s * 6, -7, 0, 1.7],
      [s * 7, -4, 1, 0.85],
      [s * 6, 1, 2, 0.02],
    );
}

export function hazard(k: Kit) {
  blacken(k);
  if (k.name === "sand_trap") burrow(k);
  else if (k.name === "lava_geyser") plume(k);
  else if (k.name.startsWith("spike")) steelwork(k);
  else geology(k);
  fit(k);
}
