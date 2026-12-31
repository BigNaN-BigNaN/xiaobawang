import { publish, BladeEmission } from "./exporter";
import { NodeIO, getBounds, type GLTF } from "@gltf-transform/core";
import { Matrix4 } from "three";
import { readFileSync, lstatSync } from "node:fs";
import { dimensions } from "./stages/hazards";
import { createHash } from "node:crypto";

export function registerAsset<T>(jobs: Map<string, T>, id: string, job: T) {
  if (
    !/^[a-z0-9_]+$/.test(id) ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(id)
  )
    throw Error("Invalid asset ID: " + JSON.stringify(id));
  if (jobs.has(id)) throw Error("Duplicate asset ID: " + id);
  jobs.set(id, job);
}

const slots = new Map(
  Object.entries({
    boss_beetle: ["blackShell", "brushedGold", "furnaceRed"],
    beetle_bolt: ["hotRed", "whiteTip"],
    water_leaper: ["darkShell", "greenRim"],
    forest_gunner: ["darkShell", "amberAccent"],
    spore_turret: ["darkShell", "furnaceRed"],
    leaper: ["darkShell", "amberAccent"],
    forest_vine: ["bark", "greenRim"],
    base_deck: ["steel", "amberAccent"],
    boss_arena_act3: ["blackSteel", "goldEdge", "wetFloor"],
    ryu: ["blueSteelBlade", "ionEdge", "giltRune"],
    overhead_pipe: ["chrome"],
    boss_mantis: ["weakPulse", "plasmaCut"],
    boss_night_diver: ["sonar", "arc", "ember"],
    pickup_ninpo: ["spirit"],
    waterfall_column: ["cascade"],
    canyon_backdrop: ["cascade"],
    boss_arena_act2: ["cascade"],
  }),
);

export function validateFields(id: string, json: GLTF.IGLTF) {
  function check(
    label: string,
    values: number[],
    count: number,
    min = -Infinity,
    max = Infinity,
  ) {
    if (
      !Array.isArray(values) ||
      values.length !== count ||
      !values.every((v) => Number.isFinite(v) && v >= min && v <= max)
    )
      throw Error(id + " invalid " + label + ": " + String(values));
  }
  for (const m of json.materials ?? []) {
    const p = m.pbrMetallicRoughness;
    for (const key of ["metallicFactor", "roughnessFactor"] as const)
      if (p?.[key] !== undefined) check(m.name + "." + key, [p[key]], 1, 0, 1);
    if (p?.baseColorFactor !== undefined)
      check(m.name + ".baseColorFactor", p.baseColorFactor, 4, 0, 1);
    if (m.emissiveFactor !== undefined)
      check(m.name + ".emissiveFactor", m.emissiveFactor, 3, 0, 1);
    const ext = m.extensions?.KHR_materials_emissive_strength as
      { emissiveStrength?: number } | undefined;
    if (ext?.emissiveStrength !== undefined)
      check(m.name + ".emissiveStrength", [ext.emissiveStrength], 1, 0);
    if (m.normalTexture?.scale !== undefined)
      check(m.name + ".normalTexture.scale", [m.normalTexture.scale], 1);
  }
  for (const n of json.nodes ?? []) {
    if (n.translation !== undefined)
      check(n.name + ".translation", n.translation, 3);
    if (n.rotation !== undefined) check(n.name + ".rotation", n.rotation, 4);
    if (n.scale !== undefined) check(n.name + ".scale", n.scale, 3, 1e-4);
    if (n.matrix !== undefined) {
      const a = n.matrix;
      check(n.name + ".matrix", a, 16);
      const scales = [0, 4, 8].map((i) => Math.hypot(a[i], a[i + 1], a[i + 2]));
      check(n.name + ".matrix scale", scales, 3, 1e-4);
      const determinant = new Matrix4().fromArray(a).determinant();
      if (
        !Number.isFinite(determinant) ||
        determinant <= 1e-8 * scales[0] * scales[1] * scales[2]
      )
        throw Error(id + " degenerate or mirrored matrix: " + n.name);
    }
  }
}

export async function manifest(dir: string, names: string[]) {
  const io = new NodeIO().registerExtensions([BladeEmission]),
    models = [];
  const files = new Map<string, string>();
  for (const id of names) registerAsset(files, id, id + ".glb");
  if (new Set(files.values()).size !== files.size)
    throw Error("Duplicate asset file");
  for (const [id, file] of files) {
    const path = dir + "/" + file;
    if (file !== id + ".glb" || !lstatSync(path).isFile())
      throw Error("Invalid asset file: " + path);
    const bytes = readFileSync(path);
    // binaryToJSON rejects external buffers and images before document conversion.
    const doc = await io.binaryToJSON(bytes).catch((cause) => {
      throw Error("Invalid GLB: " + path, { cause });
    });
    validateFields(id, doc.json);
    const root = (await io.readJSON(doc)).getRoot();
    const active = new Set<string>(),
      bound = new Set<string>();
    const scene = root.getDefaultScene() ?? root.listScenes()[0];
    scene.traverse((node) => {
      active.add(node.getName());
      for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
        const name = primitive.getMaterial()?.getName();
        if (name) bound.add(name);
      }
    });
    const materials = [
      ...new Set(root.listMaterials().map((m) => m.getName())),
    ];
    const requiredMaterials = slots.get(id) ?? [];
    for (const name of requiredMaterials)
      if (!bound.has(name)) throw Error(id + " missing bound material " + name);
    const { min, max } = getBounds(scene);
    const size = max.map((v, i) => +(v - min[i]).toFixed(3));
    const nodes = root.listNodes(),
      joints = nodes.map((n) => n.getName());
    if (
      !size.every((v) => Number.isFinite(v) && v > 0) ||
      new Set(joints).size !== nodes.length
    )
      throw Error(id);
    for (const tex of root.listTextures())
      if (tex.getSize()?.join() !== "512,512") throw Error(tex.getName());
    const required: Record<string, string> = {
      boss_beetle:
        "root carapaceL carapaceR core mandibleL mandibleR muzzle legL legR",
      beetle_bolt: "root core tail",
      water_leaper: "root body fin jaw",
      forest_gunner:
        "root pelvis torso head armL armR forearmL forearmR legL legR shinL shinR cannon muzzle",
      spore_turret: "root bulb muzzle",
      leaper: "root torso legs",
      forest_vine: "root grip",
      base_deck: "root cap belt",
      boss_arena_act3: "root floor leftDeck rightDeck",
      forest_floor: "root",
      forest_backdrop: "root",
      base_backdrop: "root",
      ryu: "pelvis torso head swordPivot swordBladeNormal swordBladePower scarfTail1 scarfTail2 scarfSeg1 scarfSeg2 scarfSeg3 scarfSeg4 scarfSeg5 contactShadow",
      boss_night_diver:
        "root body head weakCore armL armR clawL clawR legL legR tail tail1 tail2 tail3 tail4 tail5 thruster elbowL elbowR shinL shinR footL footR",
      flyer: "wingL wingR",
      spike_ball: "wheel",
      sand_trap: "jawL jawR",
      lava_geyser: "swirl",
      turret: "yaw barrel muzzle",
      waterfall_column: "flow",
      boss_mantis:
        "pelvis thorax chest head armL armR legL legR shinL shinR scytheL scytheR weakCore wingL wingR",
      container: "runes",
      chamber: "specimenBody",
    };
    const expected = (Object.hasOwn(required, id) ? required[id] : "")
      .split(" ")
      .filter(Boolean);
    if (["guard", "gunner", "jet_trooper", "canyon_ninja"].includes(id))
      expected.push("pelvis", "torso", "head");
    if (["ryu", "guard", "gunner", "jet_trooper", "canyon_ninja"].includes(id))
      for (const side of ["L", "R"])
        for (const key of ["arm", "forearm", "leg", "shin"])
          expected.push(key + side);
    if (id === "crawler")
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          for (const key of ["piston", "foot"])
            expected.push(key + s + "_" + t);
    for (const j of expected)
      if (!active.has(j)) throw Error(id + " missing " + j);
    if (
      Object.hasOwn(dimensions, id) &&
      dimensions[id].some((v, i) => v !== size[i])
    )
      throw Error(id + " dimensions " + size);
    if (
      (id === "ryu" && (size[1] < 32 || size[1] > 34)) ||
      (id === "boss_mantis" && (size[1] < 64 || size[1] > 78))
    )
      throw Error(id + " height");
    const sizes: Record<string, number[]> = {
      boss_beetle: [40, 32, 20],
      beetle_bolt: [16, 8, 8],
      water_leaper: [24, 16, 12],
      forest_gunner: [24, 32, 14],
      spore_turret: [16, 16, 12],
      leaper: [24, 16, 12],
      forest_floor: [32, 32],
      forest_vine: [16, 8, 8],
      base_deck: [32, 16, 16],
    };
    const topAligned = ["forest_floor", "forest_vine", "base_deck"].includes(
      id,
    );
    if (expected.includes("root")) pivot("root", 0, 0, 0);
    if (
      Object.hasOwn(sizes, id) &&
      sizes[id].some(
        (v, i) =>
          Math.abs(max[i] - min[i] - v) > 1e-4 ||
          Math.abs(max[i] + min[i] + (i === 1 && topAligned ? v : 0)) > 1e-4,
      )
    )
      throw Error(id + " bounds " + min + " / " + max);
    if (id === "boss_arena_act3") {
      for (const [key, x, y, w] of [
        ["floor", 0, -90, 256],
        ["leftDeck", -48, -42, 64],
        ["rightDeck", 48, -10, 64],
      ] as const) {
        pivot(key, x, y, 0);
        const b = getBounds(nodes.find((n) => n.getName() === key)!);
        if (b.min[0] !== x - w / 2 || b.max[0] !== x + w / 2 || b.max[1] !== y)
          throw Error(id + " " + key);
      }
    }
    const anchor = topAligned
      ? "top center"
      : Object.hasOwn(sizes, id) && id !== "forest_gunner"
        ? "center"
        : id === "spikes"
          ? "bottom center"
          : ["cavern_wall", "spike_ball", "sand_trap", "lava_geyser"].includes(
                id,
              )
            ? "center"
            : [
                  "desert_floor",
                  "cavern_floor",
                  "floor_deck",
                  "dam_bridge",
                  "moving_platform",
                  "canyon_floor",
                ].includes(id)
              ? "top center"
              : id === "boss_night_diver"
                ? "body at origin, sole Y = -33, weakCore (11,12,0)"
                : id === "turret"
                  ? "base center"
                  : id === "crt"
                    ? "screen plane"
                    : id === "boss_mantis"
                      ? "pelvis at origin; sole Y = " + min[1].toFixed(4)
                      : joints.includes("pelvis")
                        ? "actor center, pelvis y=-1"
                        : id === "chamber"
                          ? "8x8 tile center"
                          : id === "door_airlock"
                            ? "door seam center"
                            : "model pivot (0,0,0)";
    function pivot(name: string, ...xyz: number[]) {
      const position = nodes
        .find((n) => n.getName() === name)
        ?.getWorldTranslation();
      if (!position || xyz.some((v, i) => Math.abs(position[i] - v) > 1e-4))
        throw Error(id + " invalid anchor " + name);
    }
    if (joints.includes("pelvis"))
      pivot("pelvis", 0, id === "boss_mantis" ? 0 : -1, 0);
    if (id === "boss_night_diver") {
      pivot("body", 0, 0, 0);
      pivot("weakCore", 11, 12, 0);
      if (Math.abs(min[1] + 33) > 1e-4) throw Error(id + " invalid sole");
    }
    // The deck geometry rises above its logical walking plane in the G0 model.
    const top = id === "floor_deck" ? 0.1596834 : 0;
    if (
      (anchor === "top center" && Math.abs(max[1] - top) > 1e-4) ||
      (["bottom center", "base center"].includes(anchor) &&
        Math.abs(min[1]) > 1e-4) ||
      (anchor === "center" && Math.abs(max[1] + min[1]) > 1e-4)
    )
      throw Error(id + " invalid " + anchor);
    models.push({
      id,
      file,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      anchor,
      min,
      max,
      size,
      joints,
      materials,
      requiredNodes: expected,
      requiredMaterials,
      pivots: nodes.map((n) => ({
        name: n.getName(),
        parent: n.getParentNode()?.getName() ?? null,
        translation: n.getTranslation(),
        scale: n.getScale(),
        rotation: n.getRotation(),
      })),
      textures: root.listTextures().map((t) => t.getName()),
    });
    console.log(id, bytes.length, size.join(" x "));
  }
  const totalBytes = models.reduce((s, m) => s + m.bytes, 0);
  console.log("total", totalBytes);
  const oversized = models
    .filter((m) => m.bytes > 1024 * 1024)
    .map(({ id, bytes }) => ({ id, bytes }));
  if (oversized.length) console.warn("GLB > 1 MiB", oversized);
  publish(
    dir + "/../manifest.json",
    JSON.stringify(
      { units: "NES pixels; +X forward, +Y up, +Z camera", totalBytes, models },
      null,
      2,
    ) + "\n",
  );
}
