import { renderedFrame } from "../rendered";
import type {
  Actor,
  BossState,
  Semantic,
  Tile,
  EmulatorDebugSnapshot,
} from "../../shared";

export const canyonRooms = ["2-1", "2-2A", "2-2B", "2-2C", "2-2D", "2-3"];
export function isCanyon(r: Uint8Array) {
  return (
    !r[0x17] &&
    (r[0x18] === 0x22 || r[0x18] === 0x24) &&
    r[95] >= 4 &&
    r[95] <= 10
  );
}
export function desert(
  t: number,
  y: number,
  p: number,
  blank: boolean,
): Semantic {
  if (y < 42) return "hud";
  if (p === 2 && ((t >= 0xdc && t <= 0xe3) || (t >= 0xe8 && t <= 0xeb)))
    return "rock";
  if (p === 2 && y >= 208) return "wall";
  if (blank || t === 0xfc || t === 0xfe || p === 1) return "sky";
  if (t >= 0x50 && t <= 0x5f) return "conveyor";
  return y >= 176 ? "rock" : "wall";
}
export function cavern(
  t: number,
  y: number,
  p: number,
  blank: boolean,
): Semantic {
  if (y < 42) return "hud";
  if (p === 3 && t < 16) return "lava";
  if (p === 1 && ((t >= 0xd1 && t <= 0xd9) || (t >= 0xdc && t <= 0xdf)))
    return "spikes";
  if (blank || t === 0xfc || t === 0xff) return "sky";
  if (p === 1) {
    if ([0x8e, 0x8f, 0x92, 0x95].includes(t)) return "steel";
    return "rock";
  }
  if (p === 3 || t >= 0xda) return "pipe";
  return "wall";
}
// Read the displayed frame. Nametable rows survive the palette fade.
export function canyonBlank(
  d: EmulatorDebugSnapshot & { [renderedFrame]?: Uint8Array },
) {
  const pixels = d[renderedFrame];
  if (!pixels) return !d.lines.length;
  for (let i = 0; i < pixels.length; i += 4)
    if (pixels[i] | pixels[i + 1] | pixels[i + 2]) return false;
  return true;
}

// On the 2-2B exit only the hero is lit. The flyer and spike ball
// still have OAM entries but their entire rectangles are black.
export function litAtExit(
  d: EmulatorDebugSnapshot & { [renderedFrame]?: Uint8Array },
  actor: Actor,
) {
  const pixels = d[renderedFrame];
  return actor.oamIndices.some((i) => {
    if (!pixels) return true;
    const o = d.oam[i];
    for (let y = Math.max(42, o.y); y < Math.min(240, o.y + o.height); y++)
      for (let x = o.x; x < Math.min(256, o.x + 8); x++) {
        const j = (y * 256 + x) * 4;
        if (pixels[j] | pixels[j + 1] | pixels[j + 2]) return true;
      }
    return false;
  });
}

// At scrollY 190 the two B5/9D/96/CF caps are separated from the
// palette-1 side walls. The continuous floor alternates A4 or 9D with 96.
export function damSurface(t: Tile) {
  if (t.palette !== 1 || t.semantic !== "rock") return;
  const id = t.tile & 255;
  if (t.y === 210 && (id === 0xa4 || id === 0x9d || id === 0x96))
    return "primary_floor";
  if (t.y === 162 && [0xb5, 0x9d, 0x96, 0xcf].includes(id)) return "ledge";
}

// Shaft F6000, F7000, F9300. The fixed IRQ band obscures lower edges.
export function dryDeck(t: Tile) {
  return (
    t.palette === 1 &&
    t.y < 208 &&
    (t.semantic === "steel" ||
      [0xb5, 0x9d, 0x96, 0xcf, 0x99, 0xa4, 0x9c, 0xb1, 0x98].includes(
        t.tile & 255,
      ))
  );
}

const enemies: Record<number, string> = {
  0x38: "guard",
  0x39: "guard",
  0x3a: "guard",
  0x3b: "flyer",
  0x3d: "flyer",
  0x3e: "flyer",
  0x4b: "sand_trap",
  0x4d: "sand_trap",
  0x4c: "turret",
  0x5a: "turret",
  0x62: "turret",
  0x59: "enemy_projectile",
  0x5b: "lava_geyser",
  0x98: "explosion",
  0x5c: "spike_ball",
  0x2f: "explosion",
};
export function canyonKind(id: number, slot: number, boss: boolean) {
  if (boss) {
    if (slot === 23 && [0x72, 0x73, 0x74, 0x99].includes(id))
      return "boss_night_diver";
    if (slot === 16 && id === 0x32) return "explosion";
    if (slot >= 18 && slot <= 22 && id === 0x2c) return "boss_projectile";
    return undefined;
  }
  return enemies[id];
}
export function canyonSprite(t: number, p: number, boss: boolean) {
  if (boss) {
    if (t >= 0xf7) return "explosion";
    if (t >= 0x81 && t <= 0xbf) return "boss_night_diver";
    if (t === 0x51 || t === 0x53) return "boss_projectile";
  } else {
    if (t >= 0x81 && t <= 0x99) return "guard";
    if (t >= 0x9b && t <= 0xb7) return "flyer";
    if (p === 0 && t >= 0xf3) return "sand_trap";
    if (p === 1 && t >= 0xf9) return "turret";
    if (t === 0xd7) return "enemy_projectile";
    if (t === 0xf3) return "lava_geyser";
    if (t === 0xf5 || t === 0xf7) return "spike_ball";
  }
}
// OAM is already prepared for the next frame. The lower IRQ masks sprites
// while the explosion controller keeps cycling. Check the rendered core and
// rim colours locally, including the final grey-only step of the fade.
export function blastVisible(
  d: EmulatorDebugSnapshot & { [renderedFrame]?: Uint8Array },
  a: Actor,
) {
  if (!a.oamIndices.length) return false;
  const pixels = d[renderedFrame];
  const palette = d.lines[a.y]?.palette ?? d.palette;
  const rim = d.rgb[palette[22]],
    core = d.rgb[palette[23]];
  if (!rim && !core) return false;
  if (!pixels) return true;
  const right = Math.min(256, a.x + 32),
    bottom = Math.min(240, a.y + 32);
  for (let y = Math.max(42, a.y - 32); y < bottom; y++) {
    for (let x = Math.max(0, a.x - 32); x < right; x++) {
      const i = (y * 256 + x) * 4;
      const rgb = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
      if (rgb && (rgb === rim || rgb === core)) return true;
    }
  }
  return false;
}

export function nightDiver(
  r: Uint8Array,
  entities: Actor[],
  name: string,
): BossState | null {
  const body = entities.find((a) => a.kind === "boss_night_diver");
  const blast = entities.find((a) => a.slot === 16 && a.typeId === 0x32);
  // Keep the logical phase through scoring even on frames with no particles.
  const controller = r[0x38e] === 0x32 && r[0x4f6] & 128;
  if (!body && (!controller || r[0xa8])) return null;
  return {
    id: "boss_night_diver",
    name,
    hp: r[0xa8],
    maxHp: 16,
    phase: r[0xa8] ? r[0x395] : r[0xbf],
    hitFlash: r[0x43d],
    x: r[0x52d],
    y: r[0x5a5],
    facing: body?.facing ?? -1,
    parts: entities.filter(
      (a) => a === body || a === blast || a.kind === "boss_projectile",
    ),
  };
}
