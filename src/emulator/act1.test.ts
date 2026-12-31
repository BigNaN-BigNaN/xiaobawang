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
      expect(pickup?.kind).toBe("pickup_sword");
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
  let previous: ReturnType<typeof c.debug> | undefined;
  for (const mask of parseReplay(full, NG3).masks) {
    c.step(mask);
    const d = c.debug({ full: false }),
      s = adapter.read(d, previous),
      f = c.frame;
    previous = d;
    if (f === 788)
      expect(s.events).toEqual(
        ["hit", "kill"].map((type) => ({
          type,
          slot: 22,
          kind: "guard",
          x: 185,
          y: 192,
        })),
      );
    if (f === 827) {
      expect(s.entities.some((a) => a.slot === 5)).toBe(false);
      expect(s.events).toEqual(
        expect.arrayContaining([
          { type: "break", slot: 5, kind: "container", x: 147, y: 160 },
          { type: "pickup", slot: 5, kind: "pickup_energy", x: 147, y: 160 },
        ]),
      );
    }
    if (f === 1102)
      expect(s.surfaces).toMatchObject([
        { layer: "ledge", x0: 113, x1: 176, y: 114 },
        { layer: "upper_bridge", x0: 0, x1: 80, y: 130 },
        { layer: "primary_floor", x0: 0, x1: 255, y: 210 },
      ]);
    if (f === 2274)
      expect(s.surfaces?.some((b) => b.y + s.scrollY === 514)).toBe(false);
    if (f === 2500) {
      expect(s.entities).toContainEqual(
        expect.objectContaining({ slot: 23, kind: "crawler", x: 179, y: 155 }),
      );
      const row = (y: number) =>
        s.playfield.filter((t) => t.y === y && t.x < 192);
      expect(row(165)).toHaveLength(24);
      expect(row(165).every((t) => t.semantic === "rock")).toBe(true);
      expect(row(197)).toHaveLength(24);
      expect(row(197).every((t) => t.semantic === "steel")).toBe(true);
      expect(s.surfaces).toMatchObject([
        { layer: "ledge", x0: 32, x1: 95, y: 69 },
        { layer: "upper_bridge", x0: 0, x1: 191, y: 165 },
      ]);
    }
    if ((f >= 4190 && f <= 4205) || (f >= 4928 && f <= 4975)) {
      const stage = f < 4198 ? "1-1B" : f < 4932 ? "1-1C" : "1-2";
      const boss = stage === "1-2";
      expect(d.ram[95]).toBe(f < 4196 ? 1 : f < 4930 ? 2 : 3);
      expect([...d.lines[20].nametables[1].slice(854, 858)]).toEqual(
        boss ? [1, 24, 2, 10] : [1, 24, 1, stage === "1-1B" ? 11 : 12],
      );
      expect(s.stageId).toBe(stage);
      expect(s.isBossRoom).toBe(boss);
      expect(s.hud).toMatchObject({
        stageLabel: stage,
        bossName: boss ? "螳螂机甲" : null,
        bossHp: boss ? 16 : null,
        bossMaxHp: boss ? 16 : null,
      });
      expect(s.events.filter((e) => e.type === "door_enter")).toEqual(
        f === 4196 || f === 4930 ? [{ type: "door_enter", slot: 0 }] : [],
      );
    }
    if (f === 4929 || f === 4930) {
      expect(s.stageId).toBe("1-1C");
      expect(s.boss).toBeNull();
      expect(s.surfaces).toMatchObject([
        { layer: "primary_floor", x0: 0, x1: 255, y: 210 },
      ]);
      const box = s.entities.find((a) => a.slot === 6);
      expect(box).toMatchObject({ kind: "container", x: 141, y: 160 });
      expect(box?.oamIndices.map((i) => d.oam[i].x).sort()).toEqual([134, 142]);
      if (f === 4930) {
        const saved = c.save();
        c.step();
        await c.restore(saved);
        expect(c.debug().oam).toEqual(d.oam);
      }
    }
    if (f >= 4931 && f <= 4950) {
      expect(s.surfaces).toEqual([]);
      expect(s.entities).toEqual([]);
    }
    if (f === 4970)
      expect(s.surfaces).toMatchObject([{ layer: "primary_floor", y: 210 }]);
    if (f === 4270) {
      expect(s.hud).toMatchObject({ bossName: null, bossHp: null });
      expect(s.surfaces).toMatchObject([
        { layer: "upper_bridge", x0: 0, x1: 63, y: 114 },
        { layer: "upper_bridge", x0: 48, x1: 191, y: 146 },
        { layer: "primary_floor", x0: 0, x1: 255, y: 210 },
      ]);
    }
    if (f === 5068) {
      expect(s.surfaces).toMatchObject([
        {
          layer: "primary_floor",
          materialHint: "steel",
          x0: 0,
          x1: 255,
          y: 210,
        },
      ]);
      expect(s.events).toContainEqual({
        type: "boss_hit",
        slot: 23,
        kind: "boss_mantis",
        x: 181,
        y: 192,
      });
    }
    if (f === 5488) {
      expect(s.hud).toMatchObject({ bossName: s.boss!.name, bossHp: 0 });
      expect(s.events).toContainEqual({
        type: "boss_kill",
        slot: 23,
        kind: "boss_mantis",
        x: 169,
        y: 192,
      });
    }
    if (s.hero?.action === "slash") {
      expect([0, 1, 2, 3]).toContain(s.hero.slashFrame);
      if (f >= 4983 && f < 5996) phases.add(s.hero.slashFrame);
    }
    if ([2100, 3200, 4070, 4270].includes(f)) {
      const tiles = s.playfield;
      const at = (x: number, y: number) =>
        tiles.find((t) => t.x === x && t.y === y && t.palette === 1);
      if (f === 2100) {
        expect(s.surfaces).toMatchObject([
          { layer: "upper_bridge", x0: 0, x1: 63, y: 114 },
          { layer: "primary_floor", x0: 0, x1: 255, y: 210 },
        ]);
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
