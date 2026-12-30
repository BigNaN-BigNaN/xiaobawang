import type {
  EmulatorDebugSnapshot as Debug,
  RemasterFrameState as State,
} from "../shared";
export const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");
export function inspect(d: Debug, s?: State) {
  const y = s?.splitY ? 50 : 0,
    banks = d.lines[y]?.banks ?? d.chrBanks;
  const actors = s?.hero ? [s.hero, ...s.entities] : [];
  el("ppu").textContent =
    "PPU  " +
    (s?.phase ?? "通用") +
    "   X " +
    (d.lines[y]?.x ?? 0) +
    "   Y " +
    (d.lines[y]?.scrollY ?? 0) +
    "   " +
    (s?.hero?.action ?? "") +
    "\n" +
    actors
      .map((a) => a.kind + " #" + a.slot + " (" + a.x + "," + a.y + ")")
      .join("   ");
  el("banks").textContent = "CHR @ " + y + "  /  " + banks.map(hex).join("  ");
  const ctx = el<HTMLCanvasElement>("chr").getContext("2d")!,
    img = ctx.createImageData(256, 128);
  for (let t = 0; t < 512; t++)
    d.sampleTile(t, y).forEach((p, i) => {
      const x = (t >> 8) * 128 + (t % 16) * 8 + (i % 8),
        row = ((t >> 4) & 15) * 8 + (i >> 3);
      img.data.set(
        [
          [9, 14, 23, 255],
          [48, 92, 123, 255],
          [71, 211, 183, 255],
          [243, 237, 216, 255],
        ][p],
        4 * (row * 256 + x),
      );
    });
  ctx.putImageData(img, 0, 0);
  el("palette").innerHTML = Array.from(
    d.lines[y]?.palette ?? d.palette,
    (p) =>
      '<span title="' +
      hex(p) +
      '" style="background:#' +
      d.rgb[p & 63].toString(16).padStart(6, "0") +
      '"></span>',
  ).join("");
  el("ram").textContent =
    "RAM    +0 +1 +2 +3 +4 +5 +6 +7\n" +
    (s
      ? [
          0x17, 0x6d, 0x84, 0xa7, 0xc0, 0xcd, 0x37e, 0x396, 0x3ae, 0x3c6, 0x3de,
          0x4e6, 0x516, 0x58e, 0x5d6,
        ]
      : Array.from({ length: 16 }, (_, i) => i * 8)
    )
      .map(
        (a) =>
          "$" +
          hex(a).padStart(4, "0") +
          "  " +
          Array.from(d.ram.slice(a, a + 8), hex).join(" "),
      )
      .join("\n");
  el("oam").textContent =
    `OAM (可见 ${d.oam.filter((o) => o.visible).length}/${d.oam.length})\n编号 X   Y  CHR 属性  绘制\n` +
    [...d.oam]
      .sort((a, b) => Number(b.visible) - Number(a.visible))
      .map((o) =>
        [
          hex(o.index),
          hex(o.x),
          hex(o.y),
          hex(o.tile),
          hex(o.attr),
          !o.visible
            ? "—"
            : (actors.find(
                (a) => a.isSpecializedModel && a.oamIndices.includes(o.index),
              )?.kind ?? "体素"),
        ].join("  "),
      )
      .join("\n");
}
