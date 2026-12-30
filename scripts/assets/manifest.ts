import { publish, BladeEmission } from "./exporter";
import { NodeIO, getBounds } from "@gltf-transform/core";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
export async function manifest(dir: string, names: string[]) {
  const io = new NodeIO().registerExtensions([BladeEmission]),
    models = [];
  for (const id of names) {
    const file = id + ".glb",
      bytes = readFileSync(dir + "/" + file),
      root = (await io.readBinary(bytes)).getRoot();
    const { min, max } = getBounds(root.listScenes()[0]);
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
      ryu: "pelvis torso head swordPivot swordBladeNormal swordBladePower scarfTail1 scarfTail2 scarfSeg1 scarfSeg2 scarfSeg3 scarfSeg4 scarfSeg5 contactShadow",
      boss_mantis:
        "pelvis thorax chest head armL armR legL legR shinL shinR scytheL scytheR weakCore",
      container: "runes",
      chamber: "specimenBody",
    };
    const expected = (required[id] ?? "").split(" ").filter(Boolean);
    if (["ryu", "guard", "gunner"].includes(id))
      for (const side of ["L", "R"])
        for (const key of ["arm", "forearm", "leg", "shin"])
          expected.push(key + side);
    if (id === "crawler")
      for (const s of [-1, 1])
        for (const t of [-1, 1])
          for (const key of ["piston", "foot"])
            expected.push(key + s + "_" + t);
    for (const j of expected)
      if (!joints.includes(j)) throw Error(id + " missing " + j);
    if (
      (id === "ryu" && (size[1] < 32 || size[1] > 34)) ||
      (id === "boss_mantis" && (size[1] < 64 || size[1] > 78))
    )
      throw Error(id + " height");
    const anchor =
      id === "floor_deck"
        ? "top center"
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
  publish(
    dir + "/../manifest.json",
    JSON.stringify(
      { units: "NES pixels; +X forward, +Y up, +Z camera", totalBytes, models },
      null,
      2,
    ) + "\n",
  );
}
