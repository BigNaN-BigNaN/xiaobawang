import { writeFileSync, renameSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
export function publish(path: string, data: Uint8Array | string) {
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(temp, data, { flag: "wx" });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}
import { NodeIO, Extension, type WriterContext } from "@gltf-transform/core";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Kit } from "./geometry";
// The radiance multiplier is independent of the bounded linear emissive RGB.
export class BladeEmission extends Extension {
  static readonly EXTENSION_NAME = "KHR_materials_emissive_strength";
  readonly extensionName = BladeEmission.EXTENSION_NAME;
  read() {
    return this;
  }
  write(ctx: WriterContext) {
    for (const [m, i] of ctx.materialIndexMap) {
      const strength =
        m.getName() === "weakPulse"
          ? 6
          : m.getName() === "plasmaCut"
            ? 3.8
            : m.getName() === "magmaHeart"
              ? 3.2
              : m.getName() === "liquidFire"
                ? 1.8
                : m.getName() === "ionEdge"
                  ? 2.4
                  : m.getName() === "giltRune"
                    ? 1.65
                    : 1;
      if (strength === 1) continue;
      const material = ctx.jsonDoc.json.materials![i];
      material.extensions ??= {};
      material.extensions[this.extensionName] = { emissiveStrength: strength };
    }
    return this;
  }
}
const io = new NodeIO().registerExtensions([BladeEmission]);
export async function save({ parts, doc, buf, name }: Kit, dir: string) {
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
          .setArray(
            g.attributes.position.count < 65536
              ? new Uint16Array(g.index!.array)
              : new Uint32Array(g.index!.array),
          )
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
  if (name === "boss_mantis" || name === "ryu" || name === "lava_geyser")
    doc.createExtension(BladeEmission);
  publish(path, await io.writeBinary(doc));
}
