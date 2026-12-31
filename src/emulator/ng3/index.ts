import {
  forestRooms,
  forestKind,
  forestBlank,
  forestSprite,
  woodsTile,
  baseTile,
  forestSurface,
  beetle,
  isForest,
} from "./act3";
import {
  blastVisible,
  canyonBlank,
  litAtExit,
  damSurface,
  dryDeck,
  canyonKind,
  canyonSprite,
  nightDiver,
  canyonRooms,
  desert,
  cavern,
} from "./act2";
import {
  equipment,
  slashPhase,
  spriteKind,
  isLab,
  labKind,
  labSurface,
  mantis,
  transitions,
} from "./act1";
import {
  NG3,
  type Action,
  type Actor,
  type EmulatorDebugSnapshot as Debug,
  type FrameEvent,
  type Hero,
  type Phase,
  type PlatformSurface,
  type RemasterAdapter,
  type RemasterFrameState,
  type Semantic,
  type Tile,
} from "../../shared";
import { readStage } from "./stages";
function phaseOf(r: Uint8Array): Phase {
  if (r[0x17] === 80) return "story";
  if (r[0x17] === 4 && r[0x18] === 6) return "title";
  if (r[0x17] === 76 || (!r[0x17] && r[0x18] === 0x4e)) return "act-card";
  if (!r[0x17] && r[0x18] === 4 && r[0x37e] === 10) return "game-over";
  if (!r[0x17] && [64, 34, 36, 40, 42, 44, 48, 52, 54].includes(r[0x18]))
    return r[0x6d] === 3 ? "paused" : "playing";
  if (!r[0x17] && r[0xe2] === 1) return "act-card";
  return !r[0x17] || r[0x17] === 255 ? "boot" : "story";
}
function actionOf(r: Uint8Array): Action {
  const id = r[0x37e];
  if (id >= 13 && id <= 21) return "slash";
  if (id === 3 && r[0x5d6] < 128 && r[0x5d6] > 0) return "fall";
  return (
    (
      [
        "idle",
        "run",
        "crouch",
        "jump",
        "climb",
        "climb",
        "climb",
        "fall",
        "hang",
        "hang",
        "hurt",
        "idle", // casting is signalled by the ninpo event
        "jump",
      ] as Action[]
    )[id] ?? "unknown"
  );
}

import { bridgeTop, classifyLab, classifyArena } from "./lab";
const materials = new Map([
  ["1-1A", classifyLab],
  ["1-1B", classifyLab],
  ["1-1C", classifyLab],
  ["1-2", classifyArena],
]);
for (const id of canyonRooms) materials.set(id, id === "2-1" ? desert : cavern);
for (const id of forestRooms)
  materials.set(id, id === "3-1A" ? woodsTile : baseTile);
function commonTile(
  _t: number,
  y: number,
  _palette: number,
  blank: boolean,
): Semantic {
  return y < 42 ? "hud" : blank ? "sky" : "unknown";
}
export function createFallbackFrameState(d: Debug): RemasterFrameState {
  const line = d.lines[0];
  return {
    frame: d.frame,
    presentationMode: "voxel-fallback",
    phase: "unknown",
    stageId: "unknown",
    section: null,
    theme: "theater",
    isBossRoom: false,
    boss: null,
    act: null,
    substage: null,
    splitY: 0,
    scrollX: line?.x ?? 0,
    scrollY: line?.scrollY ?? 0,
    worldX: line?.x ?? 0,
    hero: null,
    entities: [],
    lives: 0,
    score: 0,
    time: 0,
    ninpo: 0,
    get playfield() {
      return grid(d, false);
    },
    rawSprites: d.oam.filter((s) => s.visible),
    events: [],
    debug: d,
  };
}
export function grid(d: Debug, stage: boolean, stageId = "1-1A") {
  const classify = materials.get(stageId) ?? commonTile;
  const labScroll = stageId === "1-1B" ? d.ram[0x84] + 256 * d.ram[0x85] : 0;
  const out: Tile[] = [];
  const empty = new Map<number, boolean>();
  for (let y = 0; y < 240;) {
    const l = d.lines[y];
    if (!l) break;
    const v = (l.scrollY + y) % 480,
      row = (v % 240) >> 3;
    let end = Math.min(240, y + 8 - (v & 7));
    for (let j = y + 1; j < end; j++) {
      const n = d.lines[j];
      if (
        n.nametables !== l.nametables ||
        n.x !== l.x ||
        n.scrollY !== l.scrollY ||
        n.banks !== l.banks ||
        n.bg !== l.bg
      )
        end = j;
    }
    for (let x = -(l.x & 7); x < 256; x += 8) {
      const u = (x + l.x) & 511,
        col = (u % 256) >> 3,
        nt = l.nametables[(u >> 8) + (v >= 240 ? 2 : 0)];
      const t = nt[row * 32 + col],
        tile = l.bg + t,
        attr = nt[960 + (row >> 2) * 8 + (col >> 2)];
      const palette = (attr >> ((row & 2) * 2 + (col & 2))) & 3;
      const physical = l.banks[tile >> 6] * 64 + (tile & 63);
      if (stage && !empty.has(physical))
        empty.set(physical, !d.sampleTile(tile, y).some(Boolean));
      const deck =
        stage &&
        (stageId === "1-1B" || stageId === "1-1C") &&
        bridgeTop(t, palette, y - (v & 7) + labScroll, (dx, dy) => {
          const next = (u + 8 * dx) & 511,
            vertical = (v + dy * 8) % 480;
          const page = l.nametables[(next >> 8) + (vertical >= 240 ? 2 : 0)];
          return page[((vertical % 240) >> 3) * 32 + ((next >> 3) & 31)];
        });
      out.push({
        x,
        y: y - (v & 7),
        clipTop: y,
        clipBottom: end,
        tile,
        bank: l.banks[tile >> 6],
        palette,
        semantic: deck
          ? "rock"
          : stage
            ? classify(t, y, palette, !!empty.get(physical), (offset) => {
                // Sample the same raster even at the viewport/nametable seam.
                const next = (u + offset * 8) & 511;
                return l.nametables[(next >> 8) + (v >= 240 ? 2 : 0)][
                  row * 32 + ((next >> 3) & 31)
                ];
              })
            : "unknown",
      });
    }
    y = end;
  }
  return out;
}
function surfaces(
  tiles: Tile[],
  room: string,
  scrollX: number,
  scrollY: number,
) {
  const out: PlatformSurface[] = [];
  const shaft = room === "2-2C";
  for (const t of tiles) {
    if (t.y < 42 || t.clipTop !== t.y) continue;
    const layer = room.startsWith("3-")
      ? forestSurface(t, room)
      : shaft
        ? dryDeck(t)
          ? "dry_platform"
          : undefined
        : room === "2-3"
          ? damSurface(t)
          : labSurface(t, room, scrollX, scrollY);
    if (!layer) continue;
    // Keep the reflection plane fixed while preserving the actual tile raster.
    const y = room === "1-1C" && layer === "primary_floor" ? 210 : t.y;
    const last = out.at(-1);
    const x1 = Math.min(255, t.x + 7);
    if (last?.layer === layer && last.y === y && last.x1 + 1 === t.x)
      last.x1 = x1;
    else
      out.push({
        id: room + ":" + layer + ":" + out.length,
        x0: Math.max(0, t.x),
        x1,
        y,
        layer,
        materialHint: shaft ? "lava_deck" : (room === "2-3" || room === "3-1A") ? "stone" : "steel",
      });
  }
  return out;
}

const rewards = [
  "shuriken",
  "fire_up",
  "fire_dragon",
  "fire_wheel",
  "vacuum_wave",
  "sword",
  "energy",
  "energy_full",
  "energy_max",
  "heal",
  "1up",
  "invincible",
];
const kinds: Record<number, string> = {
  0x2a: "projectile",
  0x1c: "collected",
  0x25: "container",
  0x24: "container",
  0x29: "container",
  0x3b: "flyer",
  0x38: "guard",
  0x42: "crawler",
  0x43: "crawler",
  0x2f: "explosion",
  0x20: "container",
  0x22: "container",
  0x34: "container",
};
const damageable = new Set([
  "water_leaper",
  "leaper",
  "forest_gunner",
  "spore_turret",
  "guard",
  "crawler",
  "flyer",
  "gunner",
  "turret",
]);

function pivot(r: Uint8Array, slot: number) {
  return { x: r[0x516 + slot], y: Math.min(239, r[0x58e + slot]) };
}

export class NinjaGaiden3Adapter implements RemasterAdapter {
  sha256 = NG3;
  read(d: Debug, previous?: Debug): RemasterFrameState {
    const r = d.ram,
      p = previous?.frame === d.frame - 1 ? previous.ram : undefined,
      phase = phaseOf(r),
      playing = phase === "playing" || phase === "paused";
    const { hud, ...room } = readStage(d, playing);
    const vertical = ["1-1B", "2-2B", "2-2C", "3-2A", "3-2C"].includes(
        room.stageId,
      ),
      scroll = r[0x84] + 256 * r[0x85],
      worldX = vertical ? 0 : scroll,
      lab = isLab(r),
      forest = playing && isForest(r),
      bugs = forest && room.isBossRoom,
      canyon = room.act === 2,
      blank = forest ? forestBlank(d) : canyon && canyonBlank(d),
      diver = canyon && room.isBossRoom,
      arena = lab && room.isBossRoom,
      events: FrameEvent[] = [],
      entities: Actor[] = [];
    transitions(r, p, events);
    let hero: Hero | null = null;
    if (playing) {
      for (let slot = 0; slot < 24; slot++) {
        const id = r[0x37e + slot],
          old = p?.[0x37e + slot];
        if (slot && (!id || slot === 3)) continue;
        const x = r[0x516 + slot],
          y = r[0x58e + slot],
          state = r[0x3c6 + slot];
        if (slot && !(r[0x4e6 + slot] & 128)) continue;
        // Before the first arena spawn the previous corridor slots can remain active during blanking.
        if (
          arena &&
          slot &&
          ![0x2f, 0x32, 0x66, 0x67, 0x68, 0x69, 0x87].includes(id) &&
          !(slot >= 8 && slot <= 10)
        )
          continue;
        if (
          diver &&
          slot &&
          (slot < 8 || slot > 10) &&
          !canyonKind(id, slot, true)
        )
          continue;
        const kind = slot
          ? ((forest
              ? (forestKind(id, slot, bugs) ?? labKind(id, slot, false))
              : canyon
                ? (canyonKind(id, slot, diver) ?? labKind(id, slot, false))
                : lab
                  ? labKind(id, slot, arena)
                  : undefined) ??
            kinds[id] ??
            "unknown")
          : "hero";
        const actor: Actor = {
          x,
          y,
          slot,
          worldX: worldX + x,
          typeId: id,
          kind,
          state,
          facing: r[0x4e6 + slot] & 64 ? -1 : 1,
          hp:
            kind === "boss_beetle" ||
            kind === "boss_mantis" ||
            kind === "boss_night_diver"
              ? r[0xa8]
              : slot
                ? damageable.has(kind)
                  ? r[0x3de + slot]
                  : null
                : r[0xa7],
          oamIndices: [],
          isSpecializedModel:
            ((forest || canyon) && kind !== "unknown") ||
            ["boss_mantis", "flyer", "gunner", "pickup"].includes(kind) ||
            kind === "hero" ||
            kind === "container" ||
            kind === "guard" ||
            kind === "crawler",
        };
        if (kind === "boss_beetle") actor.hitFlash = r[0x426 + slot];
        if (slot === 0) {
          const action = actionOf(r);
          hero = {
            ...actor,
            maxHp: hud.heroMaxHp,
            ninpoType: equipment[r[0x9f]] ?? "none",
            swordLevel: hud.swordLevel,
            action,
            slashFrame: action === "slash" ? slashPhase(r) : 0,
            invincible: r[0xad],
          };
          if (p && phaseOf(p) === "playing") {
            if (
              (action === "jump" || action === "slash") &&
              action !== actionOf(p)
            )
              events.push({ type: action, slot });
            if (r[0xa7] < p[0xa7]) events.push({ type: "hurt", slot });
            if (r[0xcd] > p[0xcd] && r[0xc4] === p[0xc4] && r[95] === p[95])
              events.push({ type: "pickup", slot });
          }
        } else {
          entities.push(actor);
          if (!p || !old || p[95] !== r[95] || !(p[0x4e6 + slot] & 128))
            continue;
          const before =
            (forest
              ? forestKind(old, slot, bugs)
              : canyon
                ? canyonKind(old, slot, diver)
                : undefined) ??
            labKind(old, slot, arena) ??
            kinds[old];
          if (
            slot >= 4 &&
            slot <= 7 &&
            before === "container" &&
            kind === "pickup"
          )
            events.push({
              type: "break",
              slot,
              kind: before,
              ...pivot(r, slot),
            });
          if (damageable.has(before)) {
            const target = { slot, kind: before, ...pivot(r, slot) };
            if (id === 0x2f)
              events.push(
                { type: "hit", ...target },
                { type: "kill", ...target },
              );
            else if (
              kind === before &&
              actor.hp !== null &&
              actor.hp < p[0x3de + slot]
            )
              events.push({ type: "hit", ...target });
          }
        }
      }
    }
    const actors = hero ? [hero, ...entities] : entities;
    const rawSprites = d.oam.filter((s) => {
      if (blank) return false;
      if (!s.visible) return false;
      // F16944 and F23942 retain the last OAM page after RAM teardown.
      if (
        forest &&
        s.y >= 42 &&
        (r[95] === 16 || (!r[0xa7] && !entities.length))
      )
        return false;
      if (!hero || s.y < 42) return true;

      const pal = s.attr & 3,
        t = s.tile;
      // Palette 0 carries the body, including crouch and hanging feet.
      const kind =
        (pal === 0 &&
        [0x61, 0x63, 0x6b, 0x6d, 0x6f].includes(t) &&
        entities.some(
          (a) =>
            (a.kind === "container" || a.kind === "pickup") &&
            Math.abs(a.x - s.x - 4) < 10 &&
            Math.abs(a.y - s.y - 8) < 10,
        )
          ? "container"
          : undefined) ??
        (forest
          ? forestSprite(t, pal, bugs, room.stageId === "3-1A")
          : canyon
            ? canyonSprite(t, pal, diver)
            : undefined) ??
        (pal === 1 && [0x51, 0x53, 0x5f, 0x5d].includes(t)
          ? "projectile"
          : spriteKind(t, pal, arena));
      let owner: Actor | undefined,
        best = Infinity;
      for (const a of actors) {
        // The allocated slot survives collection and alternate hidden frames.
        if (
          (lab || canyon || forest) &&
          (a.kind === "pickup" || a.kind.endsWith("projectile")) &&
          r[0x4ce + a.slot] & 4
        )
          continue;
        if (
          !(forest && kind === "crawler" && a.typeId === 0x3c) &&
          a.kind !== kind &&
          !(kind === "container" && a.kind === "pickup")
        )
          continue;
        const dx = Math.abs(a.x - s.x - 4),
          dy = Math.abs(a.y - s.y - 8);
        if (
          dx >=
            (kind.startsWith("boss_") && kind !== "boss_projectile"
              ? 48
              : kind === "hero"
                ? 42
                : kind === "explosion"
                  ? 48
                  : 20) ||
          dy >=
            (forest && a.typeId === 0x3c
              ? 44
              : kind === "boss_beetle" ||
                  kind === "boss_mantis" ||
                  kind === "boss_night_diver"
                ? 56
                : 32)
        )
          continue;
        // The upward fan has three orbiters per visible slot. In the overlap
        // between rays, compare against their local offsets before distance.
        const distance =
          a.kind === "projectile" && a.typeId === 0x2b && t === 0x5f
            ? Math.min(
                Math.abs(dx - 8) + Math.abs(dy - 9),
                Math.abs(dx - 10) + dy,
                Math.abs(dx - 7) + Math.abs(dy - 11),
              )
            : dx + dy;
        // Two fire rays can start on exactly the same anchor.
        if (
          kind.endsWith("projectile") &&
          a.oamIndices.length >=
            (a.typeId === 0x2b || (forest && a.typeId === 0x9b)
              ? 3
              : a.typeId === 0x59
                ? 1
                : 2)
        )
          continue;
        if (distance < best) {
          owner = a;
          best = distance;
        }
      }
      if (!owner) return true;
      owner.oamIndices.push(s.index);
      return !owner.isSpecializedModel;
    });
    for (const a of actors) {
      // A pivot or a mirrored accessory must not decide facing by OAM order.
      const votes = a.oamIndices.reduce(
        (v, i) => v + (d.oam[i].attr & 64 ? -1 : 1),
        0,
      );
      // The release pose has mirrored CHR art. Slot 23's bit 6 stays
      // clear even when the body turns, so use it only for a tied vote.
      if (a.kind === "boss_night_diver") {
        const direction = a.typeId === 0x74 ? -votes : votes;
        a.facing = direction
          ? direction < 0
            ? -1
            : 1
          : r[0x4e6 + a.slot] & 64
            ? 1
            : -1;
      } else if (a.kind === "boss_mantis")
        a.facing = r[0x4e6 + a.slot] & 64 ? 1 : -1;
      else if (a.kind === "container") a.facing = 1;
      else if (a.kind === "hero" && r[0x89] & 3)
        a.facing = r[0x89] & 2 ? -1 : 1;
      else if (votes) a.facing = votes < 0 ? -1 : 1;
      if (!a.oamIndices.length && !canyon && !forest)
        a.isSpecializedModel = false;
      if (lab || canyon || forest) {
        if (a.kind === "pickup")
          a.kind = "pickup_" + (rewards[r[0x3de + a.slot]] ?? "item");
        if (a.kind === "projectile")
          a.kind = "ninpo_" + rewards[a.typeId - 0x2a];
      }
    }
    // The pickup slot stays allocated after collection. Preserve its identity
    // on the event even when no sprite survives to the output frame.
    if (p && (lab || canyon || forest) && p[95] === r[95]) {
      for (let slot = 4; slot <= 7; slot++) {
        if (
          (r[0x4e6 + slot] & 0x82) !== 0x82 ||
          (p[0x4e6 + slot] & 0x82) !== 0x80 ||
          !(r[0x4ce + slot] & 4)
        )
          continue;
        const reward = rewards[r[0x3de + slot]];
        if (!reward || labKind(r[0x37e + slot], slot, false) !== "pickup")
          continue;
        const existing = events.find(
          (e) => e.type === "pickup" && e.slot === 0,
        );
        const event = {
          type: "pickup" as const,
          slot,
          kind: "pickup_" + reward,
          ...pivot(r, slot),
        };
        if (existing) Object.assign(existing, event);
        else events.push(event);
      }
      for (const e of events)
        if (e.type === "ninpo")
          Object.assign(e, { kind: "ninpo_" + rewards[r[0x9f]] });
    }
    for (const e of events) {
      if ((e.type === "pickup" || forest || (p && isForest(p))) && e.slot === 0)
        Object.assign(e, { kind: e.kind ?? "hero", ...pivot(r, 0) });
    }
    // The shaft IRQ switches to a fixed lava strip and masks sprites.
    // Use the clipped raster boundary, not the tile origin or actor pivot.
    const shaft = room.stageId === "2-2C";
    const canyonExit = canyon && !diver && room.stageId === canyonRooms[r[95] - 5];
    const forestExit = forest && room.stageId === forestRooms[r[95] - 11];
    const visible = entities.filter((a) => {
      if (blank) return false;
      if ((forestExit || canyonExit) && !litAtExit(d, a)) return false;
      if (room.stageId === "1-1C" && r[95] === 3 && !a.oamIndices.length)
        return false;
      // Act 4 preallocates five empty slots on the handoff frame.
      if (
        room.stageId === "4-1A" &&
        a.slot >= 11 &&
        a.slot <= 15 &&
        a.typeId === 0x30 &&
        !a.x &&
        !a.y &&
        !a.oamIndices.length
      )
        return false;
      if ((diver || bugs) && a.kind === "explosion") return blastVisible(d, a);
      if (forest && a.kind !== "unknown" && !a.oamIndices.length) return false;
      if (
        shaft &&
        a.oamIndices.length &&
        a.oamIndices.every((i) => {
          const y = d.oam[i].y;
          return y >= 208 && d.lines[y]?.scrollY === 434;
        })
      )
        return false;
      return (
        a.oamIndices.length ||
        !(
          (lab || canyon || forest) &&
          (a.kind.startsWith("pickup_") ||
            (canyon && a.kind === "container") ||
            a.kind.endsWith("projectile") ||
            a.kind.startsWith("ninpo_"))
        )
      );
    });
    let tiles: Tile[] | undefined;
    const rasterX = d.lines[50]?.x ?? 0;
    const cameraX = worldX + (((rasterX - worldX + 256) & 511) - 256);
    return {
      frame: d.frame,
      phase,
      ...room,
      boss:
        bugs && !blank
          ? beetle(r, visible, hud.bossName!)
          : diver
            ? nightDiver(r, visible, hud.bossName!)
            : arena
              ? mantis(r, entities, hud.bossName!)
              : null,
      hud: playing ? hud : undefined,
      presentationMode: playing ? "stage3d" : "theater",
      splitY: playing ? 42 : 0,
      scrollX: d.lines[50]?.x ?? 0,
      scrollY: vertical ? scroll : playing ? 0 : (d.lines[50]?.scrollY ?? 0),
      worldX,
      hero,
      entities: visible,
      lives: hud.lives,
      score: hud.score,
      time: hud.time,
      ninpo: hud.ninpo,
      get playfield() {
        return (tiles ??= grid(d, playing, room.stageId));
      },
      get surfaces() {
        if (blank) return [];
        if (forest) {
          const layers = surfaces(
            this.playfield,
            room.stageId,
            cameraX,
            scroll,
          );
          for (const a of visible)
            if (a.kind === "moving_platform")
              layers.push({
                id: "platform:" + a.slot,
                layer: "dry_platform",
                x0: Math.max(0, a.x - 12),
                x1: Math.min(255, a.x + 11),
                y: Math.min(...a.oamIndices.map((i) => d.oam[i].y)),
                materialHint: "steel",
              });
          return layers;
        }
        return playing && (lab || shaft || diver)
          ? surfaces(this.playfield, room.stageId, cameraX, scroll)
          : undefined;
      },
      rawSprites,
      events,
      debug: d,
    };
  }
}
const adapters = new Map<string, RemasterAdapter>();
export function registerAdapter(a: RemasterAdapter) {
  adapters.set(a.sha256, a);
}
export function adapterFor(hash: string) {
  return adapters.get(hash);
}
registerAdapter(new NinjaGaiden3Adapter());
