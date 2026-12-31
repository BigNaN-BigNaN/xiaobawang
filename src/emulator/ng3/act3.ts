import { renderedFrame } from "../rendered";
﻿import type {
  Actor,
  EmulatorDebugSnapshot,
  BossState,
  Semantic,
  Tile,
  PlatformSurface,
} from "../../shared";

export const forestRooms = ["3-1A", "3-2A", "3-2B", "3-2C", "3-2D", "3-3A"];
export function isForest(r: Uint8Array) {
  return (
    !r[0x17] && (r[24] === 0x28 || r[24] === 0x2a) && r[95] >= 10 && r[95] <= 16
  );
}
// F18763 keeps the HUD lit while the next room preloads below it.
export function forestBlank(
  d: EmulatorDebugSnapshot & { [renderedFrame]?: Uint8Array },
) {
  if (d.ram[95] === 16) return true;
  const pixels = d[renderedFrame];
  if (!pixels) return !d.lines.length;
  for (let i = 42 * 256 * 4; i < pixels.length; i += 4)
    if (pixels[i] | pixels[i + 1] | pixels[i + 2]) return false;
  return true;
}

const enemies: Record<number, string> = {
  0x31: "moving_platform",
  0x3c: "flyer",
  0x40: "spore_turret",
  0x60: "spore_turret",
  0x61: "spore_turret",
  0x4e: "leaper",
  0x4f: "leaper",
  0x53: "forest_gunner",
  0x54: "forest_gunner",
  0x5d: "forest_gunner",
  0x55: "enemy_projectile",
  0x56: "water_leaper",
  0x59: "enemy_projectile",
  0x5c: "spike_ball",
  0x63: "turret",
  0x79: "turret",
  0x95: "turret",
  0x9b: "enemy_projectile",
  0x64: "crawler",
  0x65: "crawler",
};
export function forestKind(id: number, slot: number, boss: boolean) {
  if (!boss) return enemies[id];
  if (slot >= 22 && ((id >= 0x6d && id <= 0x71) || id === 0x9c))
    return "boss_beetle";
  if (slot === 16 && id === 0x32) return "explosion";
  if (slot >= 16 && slot <= 21 && id === 0x2a) return "boss_projectile";
}
export function forestSprite(
  t: number,
  pal: number,
  boss: boolean,
  woods: boolean,
) {
  if (boss) {
    if (t >= 0xf7) return "explosion";
    if (t === 0x5b) return "boss_projectile";
    if (t >= 0x81 && t <= 0xbf) return "boss_beetle";
    return;
  }
  if (t >= 0x81 && t <= 0x99) return "guard";
  if (woods) {
    if (t === 0xdd || t === 0xdf || t === 0xf5 || t === 0xf7)
      return "moving_platform";
    if (t >= 0xe1 && t <= 0xed) return "water_leaper";
    if (t === 0xd3 || t === 0xdb) return "enemy_projectile";
    if (t >= 0xc1 && t <= 0xd9) return "forest_gunner";
  } else {
    if (t >= 0xf9) return "turret";
    if (t === 0xf5 || t === 0xf7) return "spike_ball";
    if (t === 0xd7 || (t === 0xaf && pal === 1)) return "enemy_projectile";
    if (t >= 0xb9 && t <= 0xbf) return pal === 2 ? "flyer" : "spore_turret";
    if (t >= 0xe1 && t <= 0xef) return "leaper";
  }
  if (t >= 0xa1 && t <= 0xaf) return "crawler";
  if (t >= 0x9b && t <= 0xb7) return "flyer";
}

const turf = [0xc0, 0xc1, 0xc4, 0xc5, 0xcb, 0xe0, 0xe1];
const ledges = [0x94, 0x95, 0x98, 0x99, 0x9c, 0x9d, 0xbc, 0xbd];
export function woodsTile(
  t: number,
  y: number,
  p: number,
  blank: boolean,
): Semantic {
  if (y < 42) return "hud";
  if (p === 3 && t >= 0x58 && t <= 0x67) return "water";
  if (p === 1 && t >= 0xb0 && t <= 0xb7) return "pipe";
  if (p === 1 && turf.includes(t)) return "rock";
  return blank || t === 0xfc ? "sky" : "foliage";
}
export function baseTile(
  t: number,
  y: number,
  p: number,
  blank: boolean,
): Semantic {
  if (y < 42) return "hud";
  if (p === 1 && [0xf4, 0xf5, 0xf8].includes(t)) return "steel";
  if (p === 1 && (t === 0x92 || t === 0xa1)) return "conveyor";
  if (p === 1 && ledges.includes(t)) return "rock";
  if (p === 2 && t >= 0xac && t <= 0xb1) return "pipe";
  if (p === 2 && t >= 0x60 && t <= 0x64) return "fortress";
  if (blank || t === 0xfc) return "sky";
  return p === 1 ? "wall" : "fortress";
}
export function forestSurface(
  t: Tile,
  room: string,
): PlatformSurface["layer"] | undefined {
  if (room === "3-1A") {
    if (t.semantic === "rock") return t.y === 146 ? "primary_floor" : "ledge";
    if (t.semantic === "pipe") return "upper_bridge";
  } else if (t.semantic === "steel" && room === "3-3A") return "primary_floor";
  else if (t.semantic === "rock" || t.semantic === "conveyor") return "ledge";
  else if (t.semantic === "pipe") return "upper_bridge";
}

export function beetle(
  r: Uint8Array,
  entities: Actor[],
  name: string,
): BossState | null {
  const body = entities.find((a) => a.slot === 23 && a.kind === "boss_beetle");
  if (!body && (r[0xa8] || r[0x38e] !== 0x32 || !(r[0x4f6] & 128))) return null;
  return {
    id: "boss_beetle",
    name,
    hp: r[0xa8],
    maxHp: 16,
    phase: r[0xa8] ? r[0x395] : r[0xbf],
    hitFlash: Math.max(r[0x43c], r[0x43d]),
    x: r[0x52d],
    y: r[0x5a5],
    facing: body?.facing ?? -1,
    parts: entities.filter(
      (a) => a.kind.startsWith("boss_") || a.kind === "explosion",
    ),
  };
}
