import type { Semantic } from "../../shared";
export function classifyLab(
  t: number,
  y: number,
  palette: number,
  blank: boolean,
  right: (offset: number) => number,
): Semantic {
  if (y < 42) return "hud";
  if (blank || t === 0xfc || t === 0xff) return "sky";
  if (
    [0x96, 0x97, 0xaa, 0xab, 0xac, 0xae, 0xb0, 0xb1, 0xb3].includes(t) &&
    palette !== 3
  )
    return "door";
  if (t >= 0x40 && t <= 0x4f) return "specimen";
  if (
    palette === 1 &&
    ((t >= 0x80 && t <= 0x83) ||
      (t >= 0x88 && t <= 0x8b) ||
      [0xb6, 0xb7, 0xd1, 0xd2, 0xd3].includes(t))
  )
    return "steel";
  if ([0xd4, 0xd8, 0xda, 0xdc, 0xdd, 0xde, 0xdf, 0xf8, 0xf9].includes(t))
    return "pipe";
  // F1102: four columns between A9 and B2, palette 3. The glass
  // housing uses palette 1. Keep blank FC cells transparent.
  if (
    palette === 3 &&
    ((t >= 0x40 && t <= 0x4e) || [0xe0, 0xe2, 0xe3, 0xe5, 0xe8].includes(t))
  )
    return "specimen";
  if (
    palette === 1 &&
    ((t >= 0xc7 && t <= 0xd0) ||
      [0xa9, 0xb2, 0xd5, 0xd6, 0xd7, 0xfa, 0xfb].includes(t))
  )
    return "chamber";
  if (palette === 1) {
    // The tank reuses deck fragments in its A0 D6 and 9E 9F A2 D5 trim.
    if (
      (t === 0xa0 && right(1) === 0xd6) ||
      (t >= 0x9e && t <= 0x9f && right(0xa1 - t) === 0xd5) ||
      (t === 0xa2 && right(1) === 0xd5)
    )
      return "wall";
    if (t === 0x8f || t === 0x91 || (t >= 0x9a && t <= 0xa8) || t === 0xb4)
      return "rock";
    if (t === 0xbe) return "pipe";
  }
  if ((palette === 1 || palette === 3) && [0xc1, 0xc3, 0xc4, 0xc6].includes(t))
    return "pipe";
  if (palette === 3) {
    if (
      [0x84, 0x85, 0x86, 0x87, 0x8d, 0xa0, 0xa2, 0xd9, 0xdb, 0xf5].includes(t)
    )
      return "pipe";
    if (
      [
        0x80, 0x81, 0x82, 0x83, 0x88, 0x89, 0x8a, 0x8b, 0xb6, 0xb7, 0xbb, 0xbc,
        0xbd, 0xbf, 0xc0, 0xc2,
      ].includes(t)
    )
      return "steel";
  }
  if ((palette === 2 || palette === 3) && (t === 0x8c || t === 0x8e))
    return "lab";
  if (
    (t >= 0xc7 && t <= 0xd0) ||
    [0xb2, 0xd5, 0xd6, 0xd7].includes(t) ||
    (palette === 1 && [0x84, 0x85, 0x86, 0x87, 0x8d, 0xa9].includes(t))
  )
    return "wall";
  if (palette === 2 && [0x8f, 0x90, 0x92, 0x93, 0xad].includes(t))
    return "wall";
  if (
    palette === 2 &&
    [0xf6, 0xf7, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xbb].includes(t)
  )
    return "lab";
  return palette === 2 ? "wall" : "lab";
}

export const classifyArena: typeof classifyLab = (t, y, p, b, right) => {
  if (y < 42 || b) return classifyLab(t, y, p, b, right);
  if (p === 1 && (t === 0x3b || (t >= 0xe0 && t <= 0xeb))) return "specimen";
  if (
    p === 3 &&
    ((t >= 0xc7 && t <= 0xd0) ||
      (t >= 0xf0 && t <= 0xf4) ||
      [0xc5, 0xd6, 0xd7, 0xfa, 0xfb].includes(t))
  )
    return "chamber";
  if (
    p === 3 &&
    [0x94, 0x95, 0x96, 0x97, 0xe6, 0xe7, 0xec, 0xed, 0xee, 0xef].includes(t)
  )
    return "steel";
  return classifyLab(t, y, p, b, right);
};

// A bridge spans a run of 80/81 with at least one B6/B7 skirt.
// A pier can interrupt the skirt for four tiles, but never the top row.
export function bridgeTop(
  tile: number,
  palette: number,
  worldY: number,
  sample: (dx: number, dy: number) => number,
) {
  if (palette !== 1 || (tile !== 0x80 && tile !== 0x81)) return false;
  // The shaft brace scrolls in before its roof is loaded (F2274).
  if (worldY === 514) return false;
  // F2500: four pier tiles extend the solid 9C/9D roof without a skirt.
  if (worldY === 482) return [0x9c, 0x9d].includes(sample(-4, 0));
  for (const direction of [-1, 1]) {
    for (let n = 0; n <= 4; n++) {
      const dx = direction * n;
      if (sample(dx, 0) !== (tile ^ (n & 1))) break;
      if (sample(dx, 1) === 0xb6 + ((tile ^ n) & 1)) return true;
    }
  }
  return false;
}
