import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { NG3 } from "../shared";
import { createCore } from "./index";
import { adapterFor, canWarp, warpToPreset, WARP_PRESETS } from "./ng3";

it("enters lab rooms and seven chapter starts through controller input and restores cached frames", async () => {
  const c = await createCore(await loadCartridge(readFileSync(localPath)));
  const adapter = adapterFor(NG3)!;
  expect(WARP_PRESETS.filter((p) => p.isBoss)).toHaveLength(9);
  await expect(warpToPreset(c, "4-3")).rejects.toThrow();
  expect(c.frame).toBe(0);
  for (const p of WARP_PRESETS.filter((p) => canWarp(p.id))) {
    const start = performance.now();
    await warpToPreset(c, p.id);
    const d = c.debug({ full: false }),
      s = adapter.read(d);
    expect(s.phase).toBe("playing");
    expect(s.act).toBe(p.act);
    expect(s.substage).toBe(p.substage);
    expect(s.presentationMode).toBe("stage3d");
    if (p.act <= 3) {
      expect(s.stageId).toBe(p.id);
      expect(s.playfield.some((t) => t.semantic === "unknown")).toBe(false);
    }
    if (p.isBoss) {
      expect(s.boss).toMatchObject({
        hp: 16,
        maxHp: 16,
        id:
          p.act === 1
            ? "boss_mantis"
            : p.act === 2
              ? "boss_night_diver"
              : "boss_beetle",
      });
      expect(s.boss?.parts?.[0].oamIndices.length).toBeGreaterThan(5);
    }
    const hash = await c.hash(),
      cold = performance.now() - start;
    c.step(128);
    const next = await c.hash(),
      t = performance.now();
    await warpToPreset(c, p.id);
    const warm = performance.now() - t;
    expect(await c.hash()).toBe(hash);
    c.step(128);
    expect(await c.hash()).toBe(next);
    console.log(
      p.id,
      d.frame,
      d.ram[95],
      s.stageId,
      hash,
      "cold ms",
      cold.toFixed(1),
      "warm ms",
      warm.toFixed(1),
    );
  }
}, 420000);
