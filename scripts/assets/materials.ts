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
