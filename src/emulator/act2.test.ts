import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { parseReplay } from "../replay";
import { NG3, type EmulatorDebugSnapshot } from "../shared";
import { createCore } from "./index";
import { adapterFor, canWarp, warpToPreset } from "./ng3";
import route from "../../replays/ng3-act2-full.json";
import heal from "../../replays/ng3-act2-heal.json";
import features from "../../replays/ng3-act2-features.json";

const adapter = adapterFor(NG3)!;
const core = async () =>
  createCore(await loadCartridge(readFileSync(localPath)));
it("follows the six Act 2 rooms and death sequence from password through Act 3", async () => {
  const c = await core(),
    { masks } = parseReplay(route, NG3);
  let prev: EmulatorDebugSnapshot | undefined;
  const rooms = new Map([
    [1000, "2-1"],
    [3278, "2-2A"],
    [3939, "2-2B"],
    [5969, "2-2C"],
    [10540, "2-2D"],
    [11388, "2-3"],
  ]);
  // $5F advances on the last displayed frame, followed by black and HUD only.
  const exits = new Map([
    [3276, ["guard:20:4", "guard:22:5"]],
    [3937, ["container:4:2", "container:6:2", "spike_ball:22:2"]],
    [5967, []],
    [10538, []],
    [
      11386,
      [
        "container:6:2",
        "enemy_projectile:21:1",
        "guard:22:5",
        "spike_ball:23:2",
      ],
    ],
  ]);
  let room = "",
    hits = 0,
    doors = 0,
    firstGone = 0;
  const kinds = new Set<string>(),
    unknown = new Set<number>();
  for (const m of masks) {
    c.step(m);
    const f = c.frame;
    if (f < 1000) continue;
    const d = c.debug({ full: false }),
      s = adapter.read(d, prev);
    if (f === 2063)
      expect(s.events).toContainEqual({
        type: "kill",
        slot: 19,
        kind: "flyer",
        x: 164,
        y: 106,
      });
    if (f === 7000) {
      expect(s.surfaces).toContainEqual(
        expect.objectContaining({
          x0: 128,
          x1: 191,
          y: 144,
          layer: "dry_platform",
          materialHint: "lava_deck",
        }),
      );
      expect(
        s.surfaces?.every((t) => t.layer === "dry_platform" && t.y < 208),
      ).toBe(true);
    }
    if (f === 8021 || f === 8051 || f === 8081)
      expect(s.events.some((e) => e.slot === 19)).toBe(false);
    if (f === 8100) {
      const damaged = d.ram.slice();
      damaged[0x3de + 19]--;
      expect(adapter.read({ ...d, ram: damaged }, prev).events).toContainEqual({
        type: "hit",
        slot: 19,
        kind: "turret",
        x: d.ram[0x516 + 19],
        y: d.ram[0x58e + 19],
      });
    }
    prev = d;
    room = rooms.get(f) ?? room;
    if (exits.has(f) || exits.has(f - 1) || exits.has(f - 2)) {
      expect(s.hud?.stageLabel).toBe(room);
      expect(s.boss).toBeNull();
      expect(s.surfaces ?? []).toEqual([]);
      expect(s.events.some((e) => e.type === "door_enter")).toBe(exits.has(f));
      expect(
        s.entities.map((a) => [a.kind, a.slot, a.oamIndices.length].join(":")),
      ).toEqual(exits.get(f) ?? []);
      expect(s.rawSprites.filter((o) => o.y >= 42)).toEqual([]);
      expect(c.rgba.some((v, i) => i % 4 !== 3 && !!v)).toBe(!exits.has(f - 1));
      if (f === 3276 || f === 11386) {
        expect(d.oam.filter((o) => o.visible && o.y >= 42)).toHaveLength(
          f === 3276 ? 9 : 10,
        );
        const save = c.save();
        c.step();
        await c.restore(save);
        expect(c.debug().oam).toEqual(d.oam);
      }
    }
    if (f <= 12674) {
      if (s.stageId !== room || s.presentationMode !== "stage3d")
        throw Error("stage " + f + " " + s.stageId);
      for (const a of s.entities) {
        kinds.add(a.kind);
        if (a.kind === "unknown") unknown.add(a.typeId);
        if (
          (a.kind.startsWith("pickup_") ||
            a.kind.endsWith("projectile") ||
            a.kind.startsWith("ninpo_")) &&
          (!a.oamIndices.length || d.ram[0x4ce + a.slot] & 4)
        )
          throw Error("hidden " + f);
      }
    }
    if (f === 3350 || f === 3800 || f === 10300 || f === 11520) {
      const semantics = new Set(s.playfield.map((t) => t.semantic));
      expect(semantics.has("rock")).toBe(true);
      if (f !== 11520)
        for (const key of ["lava", "spikes"] as const)
          expect(semantics.has(key)).toBe(true);
      if (f === 3800) expect(semantics.has("steel")).toBe(true);
    }
    for (const e of s.events) {
      if (e.type === "boss_hit") hits++;
      if (e.type === "door_enter") doors++;
      if (e.type === "boss_kill") expect(f).toBe(12162);
    }
    if (f <= 12674) {
      const layers = s.surfaces ?? [];
      if (room === "2-3" && f >= 11407 && f <= 12668) {
        expect(layers, "stone " + f).toMatchObject([
          { layer: "ledge", materialHint: "stone", x0: 64, x1: 95, y: 162 },
          { layer: "ledge", materialHint: "stone", x0: 160, x1: 191, y: 162 },
          {
            layer: "primary_floor",
            materialHint: "stone",
            x0: 0,
            x1: 255,
            y: 210,
          },
        ]);
        expect(d.lines[210].scrollY).toBe(190);
      } else if (room === "2-2C") {
        expect(layers.every((t) => t.layer === "dry_platform")).toBe(true);
      } else expect(layers, "unexpected surface " + f).toEqual([]);
    }
    if (f === 11520) {
      expect(s.boss).toMatchObject({
        id: "boss_night_diver",
        hp: 16,
        maxHp: 16,
      });
      expect(s.hud?.unverified).toBeUndefined();
    }
    if (f === 8100 || f === 10300) {
      expect(d.lines[208].scrollY).toBe(434);
      expect(
        s.entities.filter((a) => a.kind === "container").map((a) => [a.x, a.y]),
      ).toEqual(f === 8100 ? [[48, 65]] : []);
      expect(s.entities.some((a) => a.kind === "guard")).toBe(true);
    }
    if (f >= 11439 && f < 12162) {
      const body = s.entities.find((a) => a.slot === 23);
      const facing = f >= 11631 && f < 11904 ? 1 : -1;
      expect(body?.facing, "body " + f).toBe(facing);
      expect(s.boss?.facing, "boss " + f).toBe(facing);
      expect(s.boss?.phase === 0x74).toBe(
        [11592, 11694, 11848, 11957, 12125].includes(f),
      );
    }
    if (f === 11545) expect(s.boss?.hitFlash).toBe(6);
    if (f === 11700)
      expect(
        s.entities.filter((a) => a.kind === "boss_projectile"),
      ).toHaveLength(5);
    if (f >= 12162 && f <= 12675) {
      if (!s.boss && !firstGone) firstGone = f;
      const blast = s.entities.find((a) => a.slot === 16);
      const lit = f < 12343 || (f <= 12624 && (f - 12343) % 6 >= 2);
      expect(!!blast, "visible blast " + f).toBe(lit);
      if ([12162, 12220, 12383, 12384, 12441, 12624].includes(f)) {
        expect(blast?.kind, "blast " + f).toBe("explosion");
        expect(blast?.oamIndices.length).toBeGreaterThan(0);
        expect(s.boss?.parts).toContain(blast);
      }
      if (f === 12440 || f >= 12625) {
        expect(blast).toBeUndefined();
        expect(s.boss?.parts ?? []).toHaveLength(0);
      }
      if (f >= 12439 && f <= 12441)
        expect(s.hud).toMatchObject({ ninpo: 0, ninpoMax: 40 });
      if (f === 12669 || f === 12670) {
        expect(s.entities).toEqual([]);
        expect(s.rawSprites).toEqual([]);
        expect(c.rgba.some((v, i) => i % 4 !== 3 && !!v)).toBe(false);
      }
      if (f === 12670) {
        expect(s.events.some((e) => e.type === "stage_clear")).toBe(true);
        expect(d.palette[21]).toBe(15);
      }
      if (f <= 12670) {
        expect(d.ram[0xcd]).toBe(40);
        expect(s.hud?.ninpo).toBe(
          Math.max(0, 40 - 2 * Math.max(0, Math.floor((f - 12398) / 2))),
        );
        expect(s.events.some((e) => e.type === "ninpo")).toBe(false);
        expect(s.boss).toMatchObject({
          hp: 0,
          phase: f < 12397 ? 128 : f < 12438 ? 64 : 32,
        });
        expect(s.entities.some((a) => a.kind === "boss_night_diver")).toBe(
          f < 12384,
        );
      }
      expect(adapter.read(d).boss).toEqual(s.boss);
      if ([12162, 12220, 12383, 12384, 12438, 12440, 12670].includes(f)) {
        const save = c.save();
        c.step();
        await c.restore(save);
        expect(adapter.read(c.debug({ full: false })).boss).toEqual(s.boss);
      }
    }
    if (f === 12675 || f === 12739) expect(s.presentationMode).toBe("theater");
    if (f === 12785) {
      expect(s.stageId).toBe("3-1A");
      expect(s.hud?.stageLabel).toBe("3-1A");
      expect(s.boss).toBeNull();
      expect(s.entities).toEqual([]);
      expect(s.surfaces).toEqual([]);
    }
    if (f === 12990) expect(s).toMatchObject({ act: 3, phase: "playing" });
  }
  console.log({ hits, doors, firstGone, kinds, unknown });
  expect(firstGone).toBe(12671);
  expect(hits).toBe(16);
  expect(doors).toBe(5);
  expect(unknown.size).toBe(0);
}, 240000);
it("maps the rising fan and aliases 2-2 to the A entrance", async () => {
  const c = await core();
  for (const m of parseReplay(features, NG3).masks.slice(0, 1819)) {
    c.step(m);
    if (c.frame < 1818) continue;
    const s = adapter.read(c.debug({ full: false }));
    expect(s.hero?.ninpoType).toBe("fire_up");
    const rays = s.entities.filter((a) => a.kind === "ninpo_fire_up");
    expect(rays.map((a) => a.slot)).toEqual(c.frame === 1818 ? [8, 10] : [9]);
    for (const ray of rays) expect(ray.oamIndices).toHaveLength(3);
  }
  for (const id of ["2-1", "2-2", "2-3"]) expect(canWarp(id)).toBe(true);
  await warpToPreset(c, "2-2");
  expect(adapter.read(c.debug({ full: false })).stageId).toBe("2-2A");
}, 120000);

it("clips submerged shaft containers without losing the returning shuriken", async () => {
  const c = await core();
  for (const m of parseReplay(heal, NG3).masks) {
    c.step(m);
    if (![9397, 9398, 9446, 9470].includes(c.frame)) continue;
    const s = adapter.read(c.debug({ full: false }));
    expect(s.stageId).toBe("2-2C");
    const containers = s.entities.filter((a) => a.kind === "container");
    expect(containers.map((a) => a.x)).toEqual(
      c.frame === 9397 ? [112, 192] : [112],
    );
    if (c.frame === 9470) {
      expect(containers[0].y).toBe(88);
      expect(s.entities.some((a) => a.kind === "ninpo_shuriken")).toBe(true);
    }
  }
}, 120000);
