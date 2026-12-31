import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { parseReplay } from "../replay";
import { NG3, type EmulatorDebugSnapshot } from "../shared";
import { createCore } from "./index";
import {
  adapterFor,
  canWarp,
  forestPortalFrames,
  warpToPreset,
  WARP_PRESETS,
} from "./ng3";
import { forestKind, forestRooms, forestSurface } from "./ng3/act3";

const read = (name: string) =>
  parseReplay(
    JSON.parse(readFileSync("replays/ng3-" + name + ".json", "utf8")),
    NG3,
  );
it("uses only recorded inputs for the Act 3 boss entry and preserves both earlier chapters", () => {
  const full = read("act3-full"),
    boss = read("act3-boss"),
    prior = read("act2-full");
  expect(full.masks.slice(0, prior.masks.length)).toEqual(prior.masks);
  const start = boss.replay.initialState;
  if (start?.version !== 1) throw Error("Expected input-only state");
  expect(start.memory).toBeUndefined();
  expect(Uint8Array.from([...start.inputs, ...boss.masks])).toEqual(full.masks);
  expect(forestKind(0x2a, 8, true)).toBeUndefined();
  expect(forestKind(0x2a, 21, true)).toBe("boss_projectile");
  expect(forestKind(0xfe, 22, true)).toBeUndefined();
});
it("audits Act 3 through the two beetles, palette blackout and Act 4 entry", async () => {
  const { masks, replay } = read("act3-full"),
    c = await createCore(await loadCartridge(readFileSync(localPath))),
    adapter = adapterFor(NG3)!;
  let bossEntry: ReturnType<typeof c.save> | undefined;
  let prev: EmulatorDebugSnapshot | undefined,
    hits = 0,
    doors = 0,
    blasts = 0;
  const seen = new Set<string>(),
    unknown = new Set<string>(),
    unbound = new Set<string>();
  const exits = [
    [15509, 15525, "water_leaper,water_leaper"],
    [
      18762,
      18783,
      "enemy_projectile,enemy_projectile,spore_turret,leaper,leaper",
    ],
    [19545, 19561, "turret"],
    [22060, 22081, "enemy_projectile,enemy_projectile,enemy_projectile,turret"],
    [22883, 22904, "container,container"],
  ] as const;
  for (const mask of masks) {
    c.step(mask);
    if (c.frame < 12990) continue;
    const d = c.debug({ full: false }),
      s = adapter.read(d, prev),
      f = c.frame;
    prev = d;
    for (const [i, [exit, lit, actors]] of exits.entries()) {
      if (f < exit - 1 || f > lit) continue;
      expect(d.ram[95]).toBe(10 + i + Number(f >= exit));
      expect(s.hud?.stageLabel).toBe(forestRooms[i + Number(f >= exit + 2)]);
      expect(s.events.some((e) => e.type === "door_enter")).toBe(f === exit);
      expect(s.boss).toBeNull();
      expect(s.hud?.bossHp).toBe(i === 4 && f >= exit + 2 ? 16 : null);
      expect(s.entities.map((a) => a.kind).join(",")).toBe(
        f === exit - 1 || (f === exit && i % 2 === 0) ? actors : "",
      );
      if (f === exit) {
        expect(d.oam.filter((o) => o.visible && o.y >= 42)).toHaveLength(
          [9, 18, 2, 9, 9][i],
        );
        expect(s.rawSprites.filter((o) => o.y >= 42)).toEqual([]);
      }
      if (f > exit && f < lit) {
        expect(s.surfaces).toEqual([]);
        expect(s.rawSprites).toEqual([]);
      }
      if (f === lit) expect(s.surfaces?.length).toBeGreaterThan(0);
    }
    if (s.act === 3) {
      const lit = new Uint32Array(c.rgba.buffer, 42 * 256 * 4).some(
        (p) => p & 0xffffff,
      );
      const layers = s.surfaces!;
      if (!lit) {
        expect([layers.length, s.entities.length, s.rawSprites.length]).toEqual(
          [0, 0, 0],
        );
      }
      if (s.stageId === "3-1A")
        for (const t of layers)
          if (t.layer === "primary_floor")
            expect([t.y, t.materialHint]).toEqual([146, "stone"]);
      if (s.stageId === "3-3A" && lit) {
        expect(
          layers.map((t) => [t.layer, t.x0, t.x1, t.y, t.materialHint]),
        ).toEqual([
          ["ledge", 144, 207, 130, "steel"],
          ["ledge", 48, 111, 162, "steel"],
          ["primary_floor", 0, 255, 210, "steel"],
        ]);
        for (const a of s.entities)
          if (a.kind === "boss_beetle")
            expect(a.hitFlash).toBe(d.ram[0x426 + a.slot]);
      }
      for (const a of s.entities) {
        if (
          a.kind === "unknown" ||
          a.kind === "pickup_item" ||
          !a.isSpecializedModel
        )
          unknown.add(f + ":" + a.slot + ":" + a.typeId);
        seen.add(a.kind);
      }
      for (const o of s.rawSprites)
        if (o.y >= 42 && o.tile >= 0x81)
          unbound.add(s.stageId + ":" + o.tile.toString(16));
      for (const e of s.events) {
        if (e.type === "door_enter") doors++;
        if (e.type === "boss_hit") {
          hits++;
          expect(e).toMatchObject({
            kind: "boss_beetle",
            slot: 23,
            x: d.ram[0x52d],
            y: d.ram[0x5a5],
          });
        }
      }
      const blast = s.entities.some((a) => a.typeId === 0x32);
      if (blast) blasts++;
      if (blast !== (f >= 23433 && f <= 23897))
        throw Error("blast visibility F" + f);
      if (f >= 23898 && s.entities.length) throw Error("stale entities F" + f);
    }
    for (const [room, frame] of Object.entries(forestPortalFrames))
      if (f === frame) {
        expect(s.stageId).toBe(room);
        expect(s.playfield.some((t) => t.semantic === "unknown")).toBe(false);
        console.log(
          room,
          f,
          s.surfaces?.map((t) => [t.x0, t.x1, t.y].join(":")).join(" "),
        );
      }
    if (f === 22990) {
      const floor = s.playfield.find(
        (t) => t.y === 210 && t.semantic === "steel",
      )!;
      expect(forestSurface(floor, "3-3A")).toBe("primary_floor");
      expect(forestSurface(floor, "3-2D")).toBeUndefined();
    }
    if (f === 14520)
      expect(s.surfaces).toContainEqual(
        expect.objectContaining({ x0: 95, x1: 118, y: 134 }),
      );
    if (f === 22990)
      expect(
        s.boss?.parts
          ?.filter((a) => a.kind === "boss_beetle")
          .map((a) => a.slot),
      ).toEqual([22, 23]);
    if (f === 23025)
      expect(s.events).toContainEqual({
        type: "ninpo",
        slot: 0,
        kind: "ninpo_fire_dragon",
        x: 113,
        y: 144,
      });
    if (f === 22401)
      expect(s.events).toContainEqual({
        type: "pickup",
        slot: 5,
        kind: "pickup_sword",
        x: 97,
        y: 65,
      });
    if (f === 22936) bossEntry = c.save();
    if (f === 22936)
      expect(await c.hash()).toBe(
        "068731879266e58af7f3a7ec4f317caf16e2033286a02d0320f745459e1f9a5a",
      );
    if (f === 23029) {
      expect(s.boss?.hitFlash).toBe(6);
      expect(
        s.boss?.parts
          ?.filter((a) => a.kind === "boss_beetle")
          .map((a) => a.hitFlash),
      ).toEqual([0, 6]);
    }
    if (f === 23433)
      expect(s.events.some((e) => e.type === "boss_kill")).toBe(true);
    if (f === 23940) {
      expect(c.rgba.some((v, i) => i % 4 !== 3 && v)).toBe(false);
      expect(s.hud?.bossHp).toBe(0);
    }
    if (f >= 23941 && f <= 23944) {
      expect(s.boss).toBeNull();
      expect(s.hud?.bossHp).toBeNull();
      expect(s.events.some((e) => e.type === "stage_clear")).toBe(f === 23941);
    }
    if (f === 24031 || f === 24090) {
      expect(s.stageId).toBe("4-1A");
      expect(s.hud?.bossHp).toBeNull();
      expect(s.entities).toEqual([]);
    }
  }
  console.log({
    hits,
    doors,
    blasts,
    seen: [...seen],
    unbound: [...unbound],
    unknown: [...unknown].slice(0, 10),
  });
  expect([...unknown]).toEqual([]);
  expect([...unbound]).toEqual([]);
  expect([hits, doors, blasts]).toEqual([16, 5, 465]);
  expect(await c.hash()).toBe(replay.checkpoints!.at(-1)!.hash);

  // Two casts leave 24 energy. The bonus counter, unlike $CD, ticks down.
  if (!bossEntry) throw Error("Missing boss entrance");
  await c.restore(bossEntry);
  for (let i = 0; i <= 750; i++) {
    const mask =
      i < 117 || i >= 469
        ? masks[22936 + i]
        : (i % 3 === 0 ? 2 : 0) | (i > 250 ? 32 : 0);
    c.step(mask);
    if ([23447, 23657, 23687].includes(c.frame)) {
      const d = c.debug({ full: false }),
        state = adapter.read(d);
      expect(d.ram[0xcd]).toBe(24);
      expect(state.hud?.bossHp).toBe(0);
      expect(state.hud?.ninpo).toBe(
        c.frame === 23447 ? 24 : c.frame === 23657 ? 9 : 0,
      );
    }
  }
}, 420000);

it("restores six playable Act 3 portals and their short aliases", async () => {
  const c = await createCore(await loadCartridge(readFileSync(localPath)));
  const presets = WARP_PRESETS.filter((p) => p.act === 3);
  expect(presets.map((p) => p.id)).toEqual(forestRooms);
  expect(presets[5]).toMatchObject({ isBoss: true, bossName: "大黄金虫" });
  for (const [id, frame] of Object.entries(forestPortalFrames)) {
    expect(canWarp(id)).toBe(true);
    await warpToPreset(c, id);
    const s = adapterFor(NG3)!.read(c.debug({ full: false }));
    expect([c.frame, s.stageId, s.phase]).toEqual([frame, id, "playing"]);
    expect(
      new Uint32Array(c.rgba.buffer, 42 * 256 * 4).some((p) => p & 0xffffff),
    ).toBe(true);
    if (id !== "3-3A") expect(s.hero?.oamIndices.length).toBeGreaterThan(0);
    expect(s.hero?.hp).toBeGreaterThan(0);
    expect(s.surfaces?.length).toBeGreaterThan(0);
    if (id === "3-3A") {
      // F22964 damage leaves the hero blinking at the fixed portal frame.
      expect(s.hero).toMatchObject({ hp: 6, oamIndices: [] });
      expect(s.boss?.hp).toBe(16);
      expect(
        s.boss?.parts
          ?.filter((a) => a.kind === "boss_beetle")
          .map((a) => a.slot),
      ).toEqual([22, 23]);
    }
    if (id.endsWith("A")) {
      const alias = id.slice(0, -1),
        hash = await c.hash();
      expect(canWarp(alias)).toBe(true);
      c.step();
      await warpToPreset(c, alias);
      expect(await c.hash()).toBe(hash);
    }
  }
  const { masks } = read("act3-full");
  while (c.frame < 23029) c.step(masks[c.frame]);
  const resumed = adapterFor(NG3)!.read(c.debug({ full: false }));
  expect(resumed.hero?.oamIndices.length).toBe(6);
  expect(resumed.boss?.hp).toBe(15);
}, 420000);
