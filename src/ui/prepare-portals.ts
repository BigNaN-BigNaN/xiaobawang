// Local offline preparation only. Run via pnpm exec tsx src/ui/prepare-portals.ts.
// No cartridge, framebuffer, scanline copies or audio samples in the preset.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { createCore } from "../emulator";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { parseReplay } from "../replay";
import forestRoute from "../../replays/ng3-act3-full.json";
import { forestPortalFrames } from "../emulator/ng3/warps";
import route from "../../replays/ng3-act2-full.json";
import { NG3 } from "../shared";

const rom = readFileSync(localPath);
const cart = await loadCartridge(rom);
assert.equal(cart.sha256, NG3);
const entries: Record<string, { frame: number; mask: number; data: string }> =
  {};
// Check distinctive PRG/CHR blocks before any state reaches the source tree.
const signatures = new Set<string>();
for (let i = 16; i + 256 <= rom.length; i += 256) {
  const block = rom.subarray(i, i + 256);
  if (new Set(block).size >= 32) signatures.add(block.toString("latin1"));
}
async function prepare(script: unknown, targets: Record<string, number>) {
  const { masks } = parseReplay(script, NG3);
  const live = await createCore(cart),
    test = await createCore(cart);
  for (const [id, end] of Object.entries(targets)) {
    while (live.frame < end - 1) live.step(masks[live.frame]);
    const s = live.save();
    assert(s.version === 2);
    const bytes = Buffer.from(s.memory, "base64"),
      start = 4 + bytes.readUInt32LE();
    const { sizes, lines } = JSON.parse(bytes.subarray(4, start).toString());
    assert.equal(sizes[0], 245760);
    bytes.fill(0, start, start + sizes[0] + sizes[1]);
    // The PPU also keeps a one-byte-per-pixel staging buffer.
    const raster = sizes.indexOf(256 * 240);
    assert(raster >= 3);
    const pos =
      start + sizes.slice(0, raster).reduce((a: number, b: number) => a + b, 0);
    bytes.fill(0, pos, pos + sizes[raster]);
    const last = Math.min(...lines.flatMap((l: number[]) => l.slice(6)));
    bytes.fill(
      0,
      start + sizes.slice(0, last).reduce((a: number, b: number) => a + b, 0),
    );
    for (const signature of signatures)
      assert(!bytes.includes(signature, 0, "latin1"), "ROM fragment in " + id);
    const mask = masks[live.frame];
    await test.restore({ ...s, memory: bytes.toString("base64") });
    test.step(mask);
    live.step(mask);
    assert.equal(await test.hash(), await live.hash());
    assert(JSON.stringify(test.save()) === JSON.stringify(live.save()));
    const data = gzipSync(bytes, { level: 9 }).toString("base64");
    entries[id] = { frame: end - 1, mask, data };
    console.log(id, end, await live.hash(), data.length, sizes.slice(0, last));
  }
}
await prepare(route, {
  "2-1": 1000,
  "2-2A": 3350,
  "2-2B": 5000,
  "2-2C": 6000,
  "2-2D": 11050,
  "2-3": 11520,
});
await prepare(forestRoute, forestPortalFrames);
writeFileSync(
  new URL("./portals.json", import.meta.url),
  JSON.stringify(entries, null, 2) + "\n",
);
