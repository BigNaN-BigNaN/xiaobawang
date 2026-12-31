import type { Document } from "@gltf-transform/core";
import * as T from "three";
import { bake } from "./textures";
export function palette(doc: Document, name: string) {
  const textures = new Map<string, ReturnType<Document["createTexture"]>[]>();
  function mat(
    id: string,
    color: number,
    m = 0.85,
    r = 0.27,
    style = "metal",
    glow = 0,
  ) {
    if (glow) style = "energy";
    if (!textures.has(style))
      textures.set(
        style,
        bake(style).map((data, i) =>
          doc
            .createTexture(
              style + "_" + ["albedo", "normal", "ORM", "emissive"][i],
            )
            .setMimeType("image/png")
            .setImage(data),
        ),
      );
    const [a, n, o, e] = textures.get(style)!,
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
      .setEmissiveTexture(glow ? e : null)
      .setEmissiveFactor([c.r * glow, c.g * glow, c.b * glow]);
  }
  const steel = mat("chrome", 0xe7f5ff, 1, 1),
    dark = mat("graphite", 0x364257, 0.72, 1),
    brass = mat("bronze", 0xe9ad62, 1, 1),
    rust = mat("oxide", 0xffbd96, 1, 1, "copper"),
    rock = mat("basalt", 0x455953, 0.04, 1, "stone"),
    red = name === "guard" || name === "gunner",
    cloth = mat("weave", red ? 0x422735 : 0x183965, 0, 1, "cloth"),
    armor = mat(
      "lacquer",
      red ? (name === "gunner" ? 0xba802f : 0x942432) : 0x215293,
      0.72,
      1,
      "lacquer",
    ),
    light = mat("arc", 0x44faff, 0.1, 0.24, "metal", 1),
    pink = mat("plasma", 0xff1973, 0.15, 0.2, "metal", 1),
    hot = mat("ember", 0xff5111, 0.2, 0.3, "metal", 1);

  if (
    name === "ryu" ||
    name === "boss_mantis" ||
    [
      "chamber",
      "specimen",
      "boss_arena_act1",
      "floor_deck",
      "steel_girder",
      "wall_block",
      "overhead_pipe",
      "copper_pipe",
      "valve",
      "bracket",
      "fg_truss",
    ].includes(name)
  ) {
    const ninja = name === "ryu";
    for (const [material, color, metal, rough] of [
      [steel, ninja ? 0xabc9db : 0x394958, 0.84, 0.78],
      [dark, 0x171d28, 0.68, 0.88],
      [brass, ninja ? 0xa1bacc : 0x243039, 0.74, 0.75],
      [rust, 0x1f3437, 0.66, 0.93],
      [rock, 0x111821, 0.39, 0.94],
      [cloth, 0x141624, 0, 1],
      [armor, 0x293344, 0.76, 0.69],
    ] as const) {
      const c = new T.Color(color);
      material
        .setBaseColorFactor([c.r, c.g, c.b, 1])
        .setMetallicFactor(metal)
        .setRoughnessFactor(rough);
    }
    if (!ninja) {
      light
        .setBaseColorFactor([0.04, 0.24, 0.31, 1])
        .setEmissiveFactor([0.024, 0.33, 0.42]);
      hot
        .setBaseColorFactor([0.31, 0.014, 0.013, 1])
        .setEmissiveFactor([0.65, 0.012, 0.006]);
    }
  }
  return {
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
  };
}
