import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createCore } from "./index";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { parseReplay, record } from "../replay";
import { NG3 } from "../shared";
import show from "../../replays/ng3-act1-1-showcase.json";
import { scanRoms } from "../cartridge/library";
const games = scanRoms();
import type { EmulatorCore } from "../shared";

async function same(a: EmulatorCore, b: EmulatorCore) {
  expect(b.frame).toBe(a.frame);
  expect(
    Buffer.from(a.audio.buffer).equals(Buffer.from(b.audio.buffer)),
    "audio F" + a.frame,
  ).toBe(true);
  expect(Buffer.from(a.rgba).equals(b.rgba), "rgba F" + a.frame).toBe(true);
  expect(await b.hash(), "hash F" + a.frame).toBe(await a.hash());
}
it("direct cross-core resume F775 and F1100, every sample and frame", async () => {
  const cart = await loadCartridge(readFileSync(localPath)),
    a = await createCore(cart);
  const masks = parseReplay(show, NG3).masks;
  for (const frame of [775, 1100]) {
    while (a.frame < frame) a.step(masks[a.frame]);
    const b = await createCore(cart);
    const start = performance.now(),
      save = a.save(),
      saveMs = performance.now() - start;
    const state = parseReplay(
      JSON.parse(JSON.stringify(record(NG3, masks.slice(frame), save))),
      NG3,
    ).replay.initialState!;
    const times = [];
    for (let i = 0; i < 11; i++) {
      const t = performance.now();
      await b.restore(state);
      times.push(performance.now() - t);
    }
    const first = times[0];
    times.sort((x, y) => x - y);
    expect(times[5]).toBeLessThan(10);
    await same(a, b);
    const light = b.debug({ full: false });
    expect(light.cpu).toEqual({});
    expect(light.ppu).toEqual({});
    expect(light.lines).toEqual(a.debug().lines);
    let elapsed = 0;
    for (let i = 0; i < 210; i++) {
      const mask = masks[a.frame] ?? (i % 20 === 0 ? 130 : 128);
      a.step(mask);
      const t = performance.now();
      b.step(mask);
      b.debug({ full: false });
      elapsed += performance.now() - t;
      await same(a, b);
    }
    console.log({
      frame,
      saveMs,
      first,
      median: times[5],
      max: times[10],
      stepDebugMs: elapsed / 210,
    });
  }
}, 60000);
it.each([...games, { mapper: 3, file: "" }])(
  "mapper $mapper binary resume",
  async (g) => {
    const cart = await loadCartridge(
      readFileSync(
        g.file ? "public/roms/" + g.file : "temp/NES/games/Robo-Ninja Climb.nes",
      ),
    );
    const a = await createCore(cart),
      b = await createCore(cart);
    for (let i = 0; i < 90; i++) a.step(i & 15);
    await b.restore(a.save());
    await same(a, b);
    for (let i = 0; i < 12; i++) {
      a.step(i);
      b.step(i);
      await same(a, b);
    }
  },
  20000,
);
it("v1 input-only replay", async () => {
  const cart = await loadCartridge(readFileSync(localPath)),
    c = await createCore(cart);
  const state = { version: 1 as const, inputs: [0, 8], romSha256: NG3 };
  await c.restore(
    parseReplay(record(NG3, Uint8Array.of(0), state), NG3).replay.initialState!,
  );
  expect(c.frame).toBe(2);
});
