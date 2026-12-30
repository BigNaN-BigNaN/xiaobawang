import {
  slashPhase,
  spriteKind,
  isLab,
  labKind,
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
  type RemasterAdapter,
  type RemasterFrameState,
  type Semantic,
  type Tile,
} from "../../shared";
import { readStage } from "./stages";
function phaseOf(r: Uint8Array): Phase {
  if (r[0x17] === 80) return "story";
  if (r[0x17] === 4 && r[0x18] === 6) return "title";
  if (r[0x17] === 76) return "act-card";
  if (!r[0x17] && r[0x18] === 4 && r[0x37e] === 10) return "game-over";
  if (!r[0x17] && [64, 34, 40, 44, 48, 52, 54].includes(r[0x18]))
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
        bridgeTop(t, palette, (dx, dy) => {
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
export class NinjaGaiden3Adapter implements RemasterAdapter {
  sha256 = NG3;
  read(d: Debug, previous?: Debug): RemasterFrameState {
    const r = d.ram,
      p = previous?.frame === d.frame - 1 ? previous.ram : undefined,
      phase = phaseOf(r),
      playing = phase === "playing" || phase === "paused";
    const { hud, ...room } = readStage(d, playing);
    const vertical = room.stageId === "1-1B",
      scroll = r[0x84] + 256 * r[0x85],
      worldX = vertical ? 0 : scroll,
      lab = isLab(r),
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
        const kind = slot
          ? ((lab ? labKind(id, slot, arena) : undefined) ??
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
            kind === "boss_mantis"
              ? r[0xa8]
              : slot
                ? ["guard", "crawler", "flyer", "gunner"].includes(kind)
                  ? r[0x3de + slot]
                  : null
                : r[0xa7],
          oamIndices: [],
          isSpecializedModel:
            ["boss_mantis", "flyer", "gunner", "pickup"].includes(kind) ||
            kind === "hero" ||
            kind === "container" ||
            kind === "guard" ||
            kind === "crawler",
        };
        if (slot === 0) {
          const action = actionOf(r);
          hero = {
            ...actor,
            maxHp: hud.heroMaxHp,
            ninpoType: hud.ninpoType,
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
            if (r[0xcd] > p[0xcd]) events.push({ type: "pickup", slot });
          }
        } else {
          entities.push(actor);
          if (
            old &&
            slot >= 4 &&
            slot <= 7 &&
            labKind(old, slot, false) === "container" &&
            kind === "pickup"
          )
            events.push({ type: "break", slot });
          if (
            old &&
            ["guard", "crawler", "flyer", "gunner"].includes(
              labKind(old, slot, false) ?? kinds[old],
            )
          ) {
            if (id === 0x2f)
              events.push({ type: "hit", slot }, { type: "kill", slot });
            else if (
              id === old &&
              actor.hp !== null &&
              p &&
              actor.hp < p[0x3de + slot]
            )
              events.push({ type: "hit", slot });
          }
        }
      }
    }
    const actors = hero ? [hero, ...entities] : entities;
    const rawSprites = d.oam.filter((s) => {
      if (!s.visible) return false;
      if (!hero || s.y < 42) return true;

      const pal = s.attr & 3,
        t = s.tile;
      // Palette 0 carries the body, including crouch and hanging feet.
      const kind =
        lab && pal === 1 && (t === 0x51 || t === 0x53) && r[0x9f] === 2
          ? "projectile"
          : spriteKind(t, pal, arena);
      let owner: Actor | undefined,
        best = Infinity;
      for (const a of actors) {
        // The allocated slot survives collection and alternate hidden frames.
        if (
          lab &&
          (a.kind === "pickup" || a.kind === "projectile") &&
          r[0x4ce + a.slot] & 4
        )
          continue;
        if (a.kind !== kind && !(kind === "container" && a.kind === "pickup"))
          continue;
        const dx = Math.abs(a.x - s.x - 4),
          dy = Math.abs(a.y - s.y - 8);
        if (
          dx >=
            (kind === "boss_mantis"
              ? 48
              : kind === "hero"
                ? 42
                : kind === "explosion"
                  ? 48
                  : 20) ||
          dy >= (kind === "boss_mantis" ? 56 : 32)
        )
          continue;
        // Two fire rays can start on exactly the same anchor.
        if (kind === "projectile" && a.oamIndices.length >= 2) continue;
        if (dx + dy < best) {
          owner = a;
          best = dx + dy;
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
      if (a.kind === "boss_mantis") a.facing = r[0x4e6 + a.slot] & 64 ? 1 : -1;
      else if (a.kind === "container") a.facing = 1;
      else if (a.kind === "hero" && r[0x89] & 3)
        a.facing = r[0x89] & 2 ? -1 : 1;
      else if (votes) a.facing = votes < 0 ? -1 : 1;
      if (!a.oamIndices.length) a.isSpecializedModel = false;
    }
    return {
      frame: d.frame,
      phase,
      ...room,
      boss: arena ? mantis(r, entities, hud.bossName!) : null,
      hud: playing ? hud : undefined,
      presentationMode: playing ? "stage3d" : "theater",
      splitY: playing ? 42 : 0,
      scrollX: d.lines[50]?.x ?? 0,
      scrollY: vertical ? scroll : playing ? 0 : (d.lines[50]?.scrollY ?? 0),
      worldX,
      hero,
      entities: lab
        ? entities.filter(
            (a) =>
              a.oamIndices.length > 0 ||
              !(a.kind === "pickup" || a.typeId === 0x2a || a.typeId === 0x2c),
          )
        : entities,
      lives: hud.lives,
      score: hud.score,
      time: hud.time,
      ninpo: hud.ninpo,
      get playfield() {
        return grid(d, playing, room.stageId);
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
