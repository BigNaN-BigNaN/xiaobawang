import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { createCore } from "./index";
import { adapterFor } from "./ng3";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { parseReplay } from "../replay";
import { NG3 } from "../shared";
import full from "../../replays/ng3-act1-full.json";
import sword from "../../replays/ng3-act1-sword.json";

const adapter = adapterFor(NG3)!;
const boot = async () =>
  createCore(await loadCartridge(readFileSync(localPath)));

it("separates crouching, standing, airborne and suspended swings and removes hidden actors", async () => {
  const c = await boot();
  for (const mask of parseReplay(sword, NG3).masks) {
    c.step(mask);
    const f = c.frame;
    if ([710, 815, 1040, 1212].includes(f)) {
      const saved = c.save();
      const modes =
        f === 815
          ? [0x0f]
          : f === 1040
            ? [0x0d]
            : f === 710
              ? [16, 20, 18]
              : [17, 21, 19];
      for (const [i, id] of modes.entries()) {
        await c.restore(saved);
        const phases = new Set<number>();
        for (let j = 1; j <= 30; j++) {
          c.step([0, 32, 1][i] | (j >= 8 && j <= 12 ? 2 : 0));
          const hero = adapter.read(c.debug({ full: false })).hero!;
          if (hero.action === "slash") {
            expect(hero.typeId).toBe(id);
            phases.add(hero.slashFrame);
          }
        }
        expect([...phases]).toEqual([0, 1, 2, 3]);
      }
      await c.restore(saved);
    }
    if (f < 1190) continue;
    const d = c.debug({ full: false }),
      s = adapter.read(d);
    const pickup = s.entities.find((a) => a.slot === 4);
    if (f === 1204) {
      expect(pickup?.kind).toBe("pickup");
      expect(pickup?.oamIndices.length).toBe(2);
    }
    if (f >= 1205) expect(pickup).toBeUndefined();
    const star = s.entities.find((a) => a.slot === 8);
    const indices = d.oam
      .filter((o) => o.visible && o.tile === 0x5b && o.y >= 42)
      .map((o) => o.index);
    expect(star?.oamIndices ?? []).toEqual(indices);
    if (!indices.length) expect(star).toBeUndefined();
    if (f === 1225 || f === 1245) expect(indices).toHaveLength(2);
    if (f === 1245)
      expect(s.hero).toMatchObject({
        typeId: 17,
        action: "slash",
        swordLevel: 2,
      });
  }
}, 120000);

it("distinguishes decks from piers, normalizes every swing and restores the whole death sequence", async () => {
  const c = await boot();
  const phases = new Set<number>();
  let deaths = 0;
  for (const mask of parseReplay(full, NG3).masks) {
    c.step(mask);
    const d = c.debug({ full: false }),
      s = adapter.read(d),
      f = c.frame;
    if (s.hero?.action === "slash") {
      expect([0, 1, 2, 3]).toContain(s.hero.slashFrame);
      if (f >= 4983 && f < 5996) phases.add(s.hero.slashFrame);
    }
    if ([2100, 3200, 4070, 4270].includes(f)) {
      const tiles = s.playfield;
      const at = (x: number, y: number) =>
        tiles.find((t) => t.x === x && t.y === y && t.palette === 1);
      if (f === 2100) {
        expect(at(160, 82)?.semantic).toBe("steel");
        expect(at(0, 114)?.semantic).toBe("rock");
      }
      if (f === 3200) {
        expect(at(128, 191)?.semantic).toBe("steel");
        expect(at(128, 159)?.semantic).toBe("rock");
      }
      if (f === 4070) expect(at(96, 114)?.semantic).toBe("rock");
      if (f === 4270) {
        const deck = tiles.filter(
          (t) => t.y === 146 && t.palette === 1 && [128, 129].includes(t.tile),
        );
        expect(deck).toHaveLength(18);
        expect(deck.every((t) => t.semantic === "rock")).toBe(true);
        expect(at(48, 154)?.semantic).toBe("steel");
        expect(at(48, 162)?.semantic).toBe("steel");
      }
    }
    if (f >= 5488 && f <= 5996) {
      deaths++;
      expect(s.boss).toMatchObject({
        hp: 0,
        x: 169,
        y: d.ram[0x5a5],
        phase: f < 5727 ? 128 : f < 5768 ? 64 : 32,
      });
      expect(
        s.boss!.parts!.some((a) => a.slot === 16 && a.kind === "explosion"),
      ).toBe(true);
      if ([5495, 5535, 5800, 5900, 5996].includes(f)) {
        const snapshot = c.save();
        c.step();
        await c.restore(snapshot);
        expect(adapter.read(c.debug({ full: false })).boss).toEqual(s.boss);
      }
    }
    if (f === 5997) expect(s.boss).toBeNull();
  }
  expect(deaths).toBe(509);
  expect([...phases].sort()).toEqual([0, 1, 2, 3]);
}, 180000);
