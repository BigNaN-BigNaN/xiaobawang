export const NG3 =
  "d24b3cd86b785b3b9c10164d6299e26a33208ab6e4bb6d989acde38dc0ab6f36";
export interface Cartridge {
  bytes: Uint8Array;
  sha256: string;
  mapper: number;
  prgSize: number;
  chrSize: number;
}
export type LoadCartridge = (data: Uint8Array | Blob) => Promise<Cartridge>;
export type SaveState =
  | {
      version: 2;
      frame: number;
      romSha256: string;
      /** Base64 binary frame snapshot, @nesjs/core 2.7.0 */ memory: string;
    }
  | {
      version: 1;
      romSha256: string;
      inputs: number[];
      memory?: string;
    };
export interface Raster {
  y: number;
  x: number;
  scrollY: number;
  banks: number[];
  bg: number;
  sprite: number;
  height: number;
  palette: Uint8Array;
  nametables: Uint8Array[];
}
export interface Sprite {
  index: number;
  x: number;
  y: number;
  tile: number;
  attr: number;
  height: number;
  visible: boolean;
}
export interface EmulatorDebugSnapshot {
  frame: number;
  cpu: Record<string, unknown>;
  ram: Uint8Array;
  ppu: Record<string, number | boolean>;
  oam: Sprite[];
  palette: Uint8Array;
  rgb: number[];
  nametables: Uint8Array[];
  chrBanks: number[];
  lines: Raster[];
  sampleTile: (tile: number, y: number) => Uint8Array;
}
export interface EmulatorCore {
  readonly cartridge: Cartridge;
  readonly frame: number;
  readonly rgba: Uint8Array;
  readonly audio: Float32Array;
  step(mask?: number): void;
  reset(): Promise<void>;
  save(): SaveState;
  restore(s: SaveState): Promise<void>;
  debug(options?: { full?: boolean }): EmulatorDebugSnapshot;
  hash(): Promise<string>;
}
export type Phase =
  | "ending"
  | "boot"
  | "title"
  | "story"
  | "act-card"
  | "playing"
  | "paused"
  | "game-over"
  | "unknown";
export type Action =
  | "idle"
  | "run"
  | "jump"
  | "fall"
  | "crouch"
  | "slash"
  | "climb"
  | "hang"
  | "hurt"
  | "unknown";
export interface Actor {
  hitFlash?: number;
  x: number;
  y: number;
  worldX: number;
  slot: number;
  typeId: number;
  kind: string;
  state: number;
  facing: 1 | -1;
  hp: number | null;
  oamIndices: number[];
  isSpecializedModel: boolean;
}
export interface Hero extends Actor {
  maxHp: number;
  swordLevel: 1 | 2;
  ninpoType: NinpoType | "fire_up";
  wallSide?: -1 | 0 | 1;
  action: Action;
  slashFrame: number;
  invincible: number;
}
export type Semantic =
  | "lava"
  | "water"
  | "spikes"
  | "laser"
  | "conveyor"
  | "moving_platform"
  | "chamber"
  | "specimen"
  | "door"
  | "foliage"
  | "cavern"
  | "factory"
  | "fortress"
  | "ark"
  | "rock"
  | "steel"
  | "wall"
  | "pipe"
  | "hazard"
  | "lab"
  | "sky"
  | "hud"
  | "unknown";
export interface Tile {
  clipTop: number;
  clipBottom: number;
  x: number;
  y: number;
  tile: number;
  bank: number;
  palette: number;
  semantic: Semantic;
}
export interface FrameEvent {
  /** NES screen pixel at the target pivot, including the HUD offset. */
  x?: number;
  y?: number;
  kind?: string;
  type:
    | "slash"
    | "hit"
    | "kill"
    | "break"
    | "pickup"
    | "hurt"
    | "jump"
    | "ninpo"
    | "boss_hit"
    | "boss_kill"
    | "stage_clear"
    | "door_enter"
    | "sword_upgrade";
  slot: number;
}
export type Theme =
  | "lab"
  | "canyon"
  | "forest"
  | "cavern"
  | "factory"
  | "fortress"
  | "ark"
  | "theater";
export type NinpoType =
  | "none"
  | "shuriken"
  | "windmill"
  | "fire_dragon"
  | "fire_wheel"
  | "vacuum_wave"
  | "invincible_wheel";
export interface BossState {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  phase: number;
  hitFlash: number;
  x: number;
  y: number;
  facing: 1 | -1;
  parts?: Actor[];
}
export interface WarpPreset {
  id: string;
  label: string;
  act: number;
  substage: number;
  section?: string;
  isBoss: boolean;
  bossName?: string;
  theme: Theme;
}
export interface HudState {
  score: number;
  lives: number;
  time: number;
  stageLabel: string;
  act: number | null;
  substage: number | null;
  section: string | null;
  ninpo: number;
  ninpoMax: number;
  ninpoType: NinpoType;
  heroHp: number;
  heroMaxHp: number;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossName: string | null;
  swordLevel: 1 | 2;
  unverified?: (keyof Omit<HudState, "unverified">)[];
}
export type VisualResetReason =
  | "reset"
  | "restore"
  | "warp"
  | "seek"
  | "stage_change"
  | "cartridge_change";

/** Visible top edge in NES screen pixels. Both endpoints are inclusive. */
export interface PlatformSurface {
  id: string;
  x0: number;
  x1: number;
  y: number;
  layer: "primary_floor" | "upper_bridge" | "ledge" | "dry_platform";
  materialHint?: "steel" | "stone" | "sand" | "lava_deck";
}

export interface RemasterFrameState {
  surfaces?: PlatformSurface[];
  stageId: string;
  section: string | null;
  theme: Theme;
  isBossRoom: boolean;
  boss: BossState | null;
  hud?: HudState;
  frame: number;
  presentationMode: "theater" | "stage3d" | "voxel-fallback";
  phase: Phase;
  act: number | null;
  substage: number | null;
  splitY: number;
  scrollX: number;
  scrollY: number;
  worldX: number;
  hero: Hero | null;
  entities: Actor[];
  lives: number;
  score: number;
  time: number;
  ninpo: number;
  playfield: Tile[];
  rawSprites: Sprite[];
  events: FrameEvent[];
  debug: EmulatorDebugSnapshot;
}
export interface RemasterAdapter {
  sha256: string;
  read(
    d: EmulatorDebugSnapshot,
    previous?: EmulatorDebugSnapshot,
  ): RemasterFrameState;
}

/** Returns palette RAM offsets, with -1 for transparent pixels. */
export function sampleSprite(d: EmulatorDebugSnapshot, s: Sprite) {
  const out = new Int8Array(8 * s.height);
  for (let row = 0; row < s.height; row++) {
    const y = s.y + row,
      sy = s.attr & 128 ? s.height - 1 - row : row;
    const tile =
      s.height === 16
        ? ((s.tile & 1) << 8) + (s.tile & 254) + (sy >> 3)
        : (d.lines[y]?.sprite ?? 0) + s.tile;
    const pixels = d.sampleTile(tile, y);
    for (let x = 0; x < 8; x++) {
      const i = pixels[(sy & 7) * 8 + (s.attr & 64 ? 7 - x : x)];
      out[row * 8 + x] = i ? 16 + 4 * (s.attr & 3) + i : -1;
    }
  }
  return out;
}
