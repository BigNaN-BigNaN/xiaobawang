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
} from "../shared";
function phaseOf(r: Uint8Array): Phase {
  if (r[0x17] === 80) return "story";
  if (r[0x17] === 4 && r[0x18] === 6) return "title";
  if (r[0x17] === 76) return "act-card";
  if (!r[0x17] && r[0x18] === 4 && r[0x37e] === 10) return "game-over";
  if (!r[0x17] && r[0x18] === 64) return r[0x6d] === 3 ? "paused" : "playing";
  if (!r[0x17] && r[0xe2] === 1) return "act-card";
  return !r[0x17] || r[0x17] === 255 ? "boot" : "story";
}
function actionOf(r: Uint8Array): Action {
  const id = r[0x37e];
  if (id >= 15 && id <= 19) return "slash";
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
      ] as Action[]
    )[id] ?? "unknown"
  );
}

function classify(
  t: number,
  y: number,
  palette: number,
  blank: boolean,
  right: (offset: number) => number,
): Semantic {
  if (y < 42) return "hud";
  if (blank || t === 0xfc || t === 0xff) return "sky";
  if (palette === 1) {
    // The tank reuses deck fragments in its A0 D6 and 9E 9F A2 D5 trim.
    if (
      (t === 0xa0 && right(1) === 0xd6) ||
      (t >= 0x9e && t <= 0x9f && right(0xa1 - t) === 0xd5) ||
      (t === 0xa2 && right(1) === 0xd5)
    )
      return "wall";
    if (t === 0x8f || t === 0x91 || (t >= 0x9a && t <= 0xa8) || t === 0xb4)
      return "rock";
    if (t === 0xbe) return "pipe";
  }
  if ((palette === 1 || palette === 3) && [0xc1, 0xc3, 0xc4, 0xc6].includes(t))
    return "pipe";
  if (palette === 3) {
    if (
      [0x84, 0x85, 0x86, 0x87, 0x8d, 0xa0, 0xa2, 0xd9, 0xdb, 0xf5].includes(t)
    )
      return "pipe";
    if (
      [
        0x80, 0x81, 0x82, 0x83, 0x88, 0x89, 0x8a, 0x8b, 0xb6, 0xb7, 0xbb, 0xbc,
        0xbd, 0xbf, 0xc0, 0xc2,
      ].includes(t)
    )
      return "steel";
  }
  if ((palette === 2 || palette === 3) && (t === 0x8c || t === 0x8e))
    return "lab";
  if (
    (t >= 0xc7 && t <= 0xd0) ||
    [0xb2, 0xd5, 0xd6, 0xd7].includes(t) ||
    (palette === 1 && [0x84, 0x85, 0x86, 0x87, 0x8d, 0xa9].includes(t))
  )
    return "wall";
  if (palette === 2 && [0x8f, 0x90, 0x92, 0x93, 0xad].includes(t))
    return "wall";
  if (
    palette === 2 &&
    [0xf6, 0xf7, 0xb6, 0xb7, 0xb8, 0xb9, 0xba, 0xbb].includes(t)
  )
    return "lab";
  return "unknown";
}
export function createFallbackFrameState(d: Debug): RemasterFrameState {
  const line = d.lines[0];
  return {
    frame: d.frame,
    presentationMode: "voxel-fallback",
    phase: "unknown",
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
export function grid(d: Debug, stage: boolean) {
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
      out.push({
        x,
        y: y - (v & 7),
        clipTop: y,
        clipBottom: end,
        tile,
        bank: l.banks[tile >> 6],
        palette,
        semantic: stage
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
    const hud = d.lines[20]?.nametables[1],
      act = playing && hud ? hud[854] : null,
      substage = playing && hud ? hud[856] : null;
    const stage = act === 1 && substage === 1 && hud?.[857] === 10;
    const worldX = r[0x84] + 256 * r[0x85],
      events: FrameEvent[] = [],
      entities: Actor[] = [];
    let hero: Hero | null = null;
    if (stage) {
      for (let slot = 0; slot < 24; slot++) {
        const id = r[0x37e + slot],
          old = p?.[0x37e + slot];
        if (slot && (!id || slot === 3)) continue;
        const x = r[0x516 + slot],
          y = r[0x58e + slot],
          state = r[0x3c6 + slot];
        if (slot && !(r[0x4e6 + slot] & 128) && id !== 0x2f) continue;
        const kind = slot ? (kinds[id] ?? "unknown") : "hero";
        const actor: Actor = {
          x,
          y,
          slot,
          worldX: worldX + x,
          typeId: id,
          kind,
          state,
          facing: r[0x4e6 + slot] & 64 ? -1 : 1,
          hp: slot
            ? ["guard", "crawler"].includes(kind)
              ? r[0x3de + slot]
              : null
            : r[0xa7],
          oamIndices: [],
          isSpecializedModel:
            kind === "hero" ||
            kind === "container" ||
            kind === "guard" ||
            kind === "crawler",
        };
        if (slot === 0) {
          const action = actionOf(r);
          hero = {
            ...actor,
            action,
            slashFrame: action === "slash" ? r[0x3ae] >> 1 : 0,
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
          if (old && kinds[old] === "container" && id === 0x1c)
            events.push({ type: "break", slot });
          if (old && ["guard", "crawler"].includes(kinds[old])) {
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
    const rawSprites = d.oam.filter((s) => {
      if (!s.visible) return false;
      if (!hero || s.y < 42) return true;

      const pal = s.attr & 3,
        t = s.tile;
      // Palette 0 carries the body, including crouch and hanging feet.
      const kind =
        (pal === 0 && t < 0x75) || (t < 0x40 && pal === 1)
          ? "hero"
          : t === 0x5b
            ? "projectile"
            : (t === 0x65 || t === 0x67) && pal === 1
              ? "explosion"
              : t >= 0xa1 && t <= 0xaf && pal === 3
                ? "crawler"
                : t >= 0x81 && t <= 0x8d && pal === 3
                  ? "guard"
                  : t >= 0x41 && t <= 0x7f && pal <= 1
                    ? "container"
                    : "";
      let owner: Actor | undefined,
        best = Infinity;
      for (const a of [hero, ...entities]) {
        if (a.kind !== kind) continue;
        const dx = Math.abs(a.x - s.x - 4),
          dy = Math.abs(a.y - s.y - 8);
        if (
          dx >= (kind === "hero" ? 42 : kind === "explosion" ? 48 : 20) ||
          dy >= 32
        )
          continue;
        if (dx + dy < best) {
          owner = a;
          best = dx + dy;
        }
      }
      if (!owner) return true;
      owner.oamIndices.push(s.index);
      return !owner.isSpecializedModel;
    });
    for (const a of [...(hero ? [hero] : []), ...entities]) {
      // A pivot or a mirrored accessory must not decide facing by OAM order.
      const votes = a.oamIndices.reduce(
        (v, i) => v + (d.oam[i].attr & 64 ? -1 : 1),
        0,
      );
      if (a.kind === "container") a.facing = 1;
      else if (a.kind === "hero" && r[0x89] & 3)
        a.facing = r[0x89] & 2 ? -1 : 1;
      else if (votes) a.facing = votes < 0 ? -1 : 1;
      if (!a.oamIndices.length) a.isSpecializedModel = false;
    }
    return {
      frame: d.frame,
      phase,
      act,
      substage,
      presentationMode: stage
        ? "stage3d"
        : playing
          ? "voxel-fallback"
          : "theater",
      splitY: playing ? 42 : 0,
      scrollX: d.lines[50]?.x ?? 0,
      scrollY: playing ? 0 : (d.lines[50]?.scrollY ?? 0),
      worldX,
      hero,
      entities,
      lives: r[0xc4],
      score: (r[0xc0] * 1000 + r[0xc1] * 100 + r[0xc2] * 10 + r[0xc3]) * 100,
      time: r[0xc5] * 100 + r[0xc6] * 10 + r[0xc7],
      ninpo: r[0xcd],
      get playfield() {
        return grid(d, stage);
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
