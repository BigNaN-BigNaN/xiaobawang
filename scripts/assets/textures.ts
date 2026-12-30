import { PNG } from "pngjs";
const cache = new Map<string, Buffer[]>();
export function bake(style: string) {
  const hit = cache.get(style);
  if (hit) return hit;
  const n = 512,
    maps = Array.from({ length: 4 }, () => new PNG({ width: n, height: n })),
    height = new Float32Array(n * n);
  const wave = (x: number) => Math.sin((x * Math.PI) / 256);
  const at = (x: number, y: number) => (x & 511) + 512 * (y & 511);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = at(x, y),
        grain = wave(y * 83 + 5 * wave(x * 16)) + 0.5 * wave(y * 139 + x * 16);
      const veins =
        wave(x * 8 + 32 * wave(y * 5)) +
        wave(y * 11 + x * 8) +
        0.4 * wave(x * 24 - y * 23);
      const weave = ((x >> 3) + (y >> 3)) % 2 ? wave(x * 32) : wave(y * 32);
      let h = grain * 0.18,
        rough = 115,
        metal = 250,
        r = 224,
        g = 232,
        b = 240,
        emission = 248;
      switch (style) {
        case "cloth":
          h = weave * 0.85 + 0.16 * wave((x + y) * 128);
          rough = 211;
          metal = 0;
          r = g = b = 202;
          break;
        case "stone":
          h = veins * 0.75 + 0.2 * grain;
          rough = 108 + 28 * veins;
          metal = 0;
          r = 173;
          g = 184;
          b = 188;
          break;
        case "copper":
          if (veins > 0.6) {
            r = 48;
            g = 157;
            b = 139;
            metal = 54;
            rough = 205;
          }
          h += veins * 0.36;
          break;
        case "scarred":
          if ((((x + 3 * y) & 127) < 2 && veins > 0.12) || veins > 2.16) {
            h = -0.79;
            r = g = b = 255;
            rough = 93;
            metal = 255;
          } else {
            h += veins * 0.12;
            r = 147;
            g = 189;
            b = 168;
            rough = 139 + veins * 27;
            metal = 197;
          }
          break;
        case "lacquer":
          h *= 0.24;
          rough = 78;
          metal = 154;
          break;
        case "glass":
          h = 0.035 * wave(x * 6);
          rough = 50;
          metal = 0;
          break;
        case "warning":
          if (((x + y) & 127) < 64) {
            r = 255;
            g = 181;
            b = 26;
          } else {
            r = g = b = 34;
          }
          rough = 158;
          break;
        case "energy":
          h = 0.1 * wave(x * 16 + y * 8);
          emission = 214 + 39 * wave(x * 16 + y * 8);
          metal = 40;
          break;
      }
      height[i] = h;
      const v = Math.round(h * 6) * 3;
      for (const [j, c] of [
        [0, [r + v, g + v, b + v]],
        [2, [252 + v, rough + v, metal]],
        [3, [emission, emission, emission]],
      ] as const) {
        for (let k = 0; k < 3; k++)
          maps[j].data[4 * i + k] = Math.min(
            255,
            Math.max(0, Math.round(c[k])),
          );
        maps[j].data[4 * i + 3] = 255;
      }
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = height[at(x - 1, y)] - height[at(x + 1, y)],
        dy = height[at(x, y + 1)] - height[at(x, y - 1)],
        len = Math.hypot(dx, dy, 3);
      maps[1].data.set(
        [dx, dy, 3]
          .map((v) => 128 + Math.round((42 * v) / len) * 3)
          .concat(255),
        4 * at(x, y),
      );
    }
  const data = maps.map((p) =>
    PNG.sync.write(p, {
      colorType: 2,
      filterType: 0,
      deflateLevel: 9,
      deflateStrategy: 0,
    }),
  );
  cache.set(style, data);
  return data;
}
