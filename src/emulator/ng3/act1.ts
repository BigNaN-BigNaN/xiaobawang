import { isForest } from "./act3";
import { isCanyon } from "./act2";
import type {
  Actor,
  BossState,
  FrameEvent,
  Hero,
  PlatformSurface,
  Tile,
} from "../../shared";

export const equipment: Hero["ninpoType"][] = [
  "shuriken",
  "fire_up",
  "fire_dragon",
  "fire_wheel",
  "vacuum_wave",
];
export const labRooms = ["1-1A", "1-1B", "1-1C", "1-2"];
// Use the rendered horizontal scroll (RAM can lead it by one step).
// Tank lids repeat in the lower trim, so only accept traced landings.
export function labSurface(
  t: Tile,
  room: string,
  scrollX: number,
  scrollY: number,
): PlatformSurface["layer"] | undefined {
  const id = t.tile & 255;
  if (t.palette !== 1) return;
  const y = t.y + (room === "1-1B" ? scrollY : 0);
  // Without the HUD split the same deck row briefly starts two pixels higher.
  const floor =
    y === (room === "1-1B" ? 690 : 210) || (room === "1-1C" && y === 208);
  if (floor && (id === 0x9c || id === 0x9d)) return "primary_floor";
  if (room === "1-2") return;
  if ((id === 0x80 || id === 0x81) && t.semantic === "rock")
    return "upper_bridge";
  if (room === "1-1B") {
    if (y === 482 && (id === 0x9c || id === 0x9d)) return "upper_bridge";
    if (y === 386 && t.x >= 32 && t.x < 96) return "ledge";
    if ([114, 210, 290].includes(y) && (id === 0xa0 || id === 0xb4))
      return "upper_bridge";
  }
  if (room !== "1-1A") return;
  const x = t.x + scrollX;
  if (y === 114 && x >= 1216 && (id === 0x80 || id === 0x81))
    return "upper_bridge";
  if (y === 130 && [0xc1, 0xc3, 0xc4, 0xc6].includes(id)) return "upper_bridge";
  if (
    (y === 114 && x >= 416 && x < 480) ||
    (y === 162 && x >= 960 && x < 992) ||
    (y === 130 && x >= 1024 && x < 1072) ||
    (y === 194 &&
      x >= 576 &&
      t.semantic === "rock" &&
      [0x9c, 0x9d, 0xa0, 0xb4].includes(id))
  )
    return "ledge";
}

export const isLab = (r: Uint8Array) =>
  r[0x17] === 0 && r[0x18] === 64 && r[0x5f] <= 4;
export function labKind(id: number, slot: number, boss: boolean) {
  if (boss) {
    if (slot === 23 && [0x66, 0x67, 0x87].includes(id)) return "boss_mantis";
    if (id === 0x68 || id === 0x69) return "boss_projectile";
    if (id === 0x32) return "explosion";
  }
  if (slot >= 4 && slot <= 7) {
    if (id >= 0x16 && id <= 0x1f) return "pickup";
    if ((id >= 0x20 && id <= 0x29) || id === 0x34) return "container";
  }
  if (slot >= 8 && slot <= 10 && id >= 0x2a && id <= 0x2e) return "projectile";
  if (id === 0x39 || id === 0x3a) return "guard";
  if (id === 0x4a) return "gunner";
}
export function transitions(
  r: Uint8Array,
  p: Uint8Array | undefined,
  events: FrameEvent[],
) {
  if (!p) return;
  const forest = isForest(p),
    canyon = isCanyon(p);
  if (forest ? p[95] >= 16 : canyon ? p[95] >= 10 : !isLab(p) || p[95] >= 4)
    return;
  const room = r[0x5f];
  if (room === p[0x5f] + 1)
    events.push({
      type:
        room === (forest ? 16 : canyon ? 10 : 4) ? "stage_clear" : "door_enter",
      slot: 0,
    });
  if (room !== p[0x5f]) return;
  if (!p[0xa9] && r[0xa9]) events.push({ type: "sword_upgrade", slot: 0 });
  if ((r[0x9f] !== p[0x9f] && r[0xc4] === p[0xc4]) || r[0xa9] > p[0xa9])
    events.push({ type: "pickup", slot: 0 });
  if (r[0xcd] < p[0xcd] && r[0x37e] !== 10 && r[0xc4] === p[0xc4])
    events.push({ type: "ninpo", slot: 0 });
  if (room === (forest ? 15 : canyon ? 9 : 3) && r[0xa8] < p[0xa8]) {
    // The struck beetle enters $0A one frame before its flash timer starts.
    const slot =
      forest && r[0xa8] && r[0x46c] === 10 && p[0x46c] !== 10 ? 22 : 23;
    const target = {
      slot,
      kind: forest
        ? "boss_beetle"
        : canyon
          ? "boss_night_diver"
          : "boss_mantis",
      x: r[0x516 + slot],
      y: Math.min(239, r[0x58e + slot]),
    };
    events.push({ type: "boss_hit", ...target });
    if (!r[0xa8]) events.push({ type: "boss_kill", ...target });
  }
}
export function mantis(
  r: Uint8Array,
  entities: Actor[],
  name: string,
): BossState | null {
  const body = entities.find((a) => a.kind === "boss_mantis");
  // The body becomes inactive before the explosion controller (slot 16).
  // Once both have been cleared, the old room can still be on screen.
  if (
    !body &&
    (r[0xa8] || !entities.some((a) => a.slot === 16 && a.typeId === 0x32))
  )
    return null;
  return {
    id: "boss_mantis",
    name,
    hp: r[0xa8],
    maxHp: 16,
    // With hp=0: 80 sinking, 40 transition, 20 final blasts (hex).
    phase: r[0xa8] ? r[0x395] : r[0xbf],
    hitFlash: r[0x43d],
    x: r[0x52d],
    y: r[0x5a5],
    facing: body?.facing ?? -1,
    parts: entities.filter(
      (a) =>
        a === body || a.kind === "boss_projectile" || a.kind === "explosion",
    ),
  };
}

export function spriteKind(t: number, pal: number, arena: boolean) {
  if (arena) {
    if (t === 0x97 || (t >= 0xb9 && t <= 0xbf)) return "boss_projectile";
    if (t >= 0xf7) return "explosion";
    if (t >= 0x81 && t <= 0xb7) return "boss_mantis";
  }
  if (pal === 2 && t >= 0x9b) return "flyer";
  if (pal === 3 && t >= 0xe5) return "gunner";
  if (pal === 3 && t >= 0x81 && t <= 0x99) return "guard";
  if (pal === 3 && t >= 0xa1 && t <= 0xaf) return "crawler";
  if (pal === 0 && t >= 0x7d) return "container";
  if ((pal === 0 && t < 0x75) || (t < 0x40 && pal === 1)) return "hero";
  if (t === 0x5b) return "projectile";
  if ((t === 0x65 || t === 0x67) && pal === 1) return "explosion";
  if (t >= 0x41 && t <= 0x7f && pal <= 1) return "container";
  return "";
}

/** Animation cursor and remaining ticks belong to the current pose, even after seek. */
export function slashPhase(r: Uint8Array): 0 | 1 | 2 | 3 {
  const cursor = r[0x3ae];
  if (r[0x37e] <= 0x0f) {
    if (cursor <= 2) return 0;
    if (cursor <= 4) return 1;
    return r[0x396] > 7 ? 2 : 3;
  }
  return cursor <= 2 ? 0 : cursor <= 8 ? 1 : cursor < 16 ? 2 : 3;
}
