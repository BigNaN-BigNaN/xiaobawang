import {
  NG3,
  type WarpPreset,
  type SaveState,
  type EmulatorCore,
} from "../../shared";
import { buttons } from "../../shared/replay";
import route from "../../../replays/ng3-act1-full.json";
import { acts, readStage } from "./stages";

export const WARP_PRESETS: WarpPreset[] = [];
for (const [key, { theme, bosses }] of Object.entries(acts)) {
  const act = Number(key);
  for (const section of act === 1 ? ["A", "B", "C"] : [""]) {
    const id = key + "-1" + section;
    WARP_PRESETS.push({
      id,
      label: id,
      act,
      substage: 1,
      section: section || undefined,
      theme,
      isBoss: false,
    });
  }
  for (const [n, bossName] of Object.entries(bosses)) {
    const id = key + "-" + n;
    WARP_PRESETS.push({
      id,
      label: id + " " + bossName,
      act,
      substage: Number(n),
      theme,
      isBoss: true,
      bossName,
    });
  }
}
const targets: Record<string, number> = {
  "1-1A": 680,
  "1-1B": 2100,
  "1-1C": 4270,
  "1-2": 5040,
};
export const canWarp = (id: string) =>
  WARP_PRESETS.some((p) => p.id === id && (!p.isBoss || p.act === 1));
const passwordDigits = ["2130", "2312", "0231", "3021", "1230", "1103", "3012"];
// Title cursor starts at the leftmost symbol. Each tap spans four video
// frames to cover lag frames in the menu's controller polling loop.
function password(act: number) {
  const sequence = new Uint8Array(1000);
  const tap = (f: number, mask: number) => sequence.fill(mask, f - 1, f + 3);
  tap(120, 8);
  tap(340, 32);
  tap(380, 8);
  let frame = 420;
  for (let i = 0; i < 4; i++) {
    let n =
      (Number(passwordDigits[act - 1][i]) - Number(passwordDigits[0][i])) & 3;
    while (n) {
      tap(frame, n === 3 ? 32 : 16);
      frame += 36;
      n = n === 3 ? 0 : n - 1;
    }
    if (i < 3) {
      tap(frame, 128);
      frame += 36;
    }
  }
  tap(frame, 8);
  return sequence;
}
const masks = new Uint8Array(targets["1-2"]);
for (const { from, to, buttons: keys } of route.inputs) {
  const mask = buttons.reduce(
    (m, k, i) => (keys.includes(k) ? m | (1 << i) : m),
    0,
  );
  for (let f = from; f <= Math.min(to, masks.length); f++) masks[f - 1] |= mask;
}
const cache = new Map<string, SaveState>();
const busy = new WeakSet<EmulatorCore>();
// Call with gameplay paused. Only locally generated states enter this cache.
export async function warpToPreset(core: EmulatorCore, presetId: string) {
  if (core.cartridge.sha256 !== NG3 || !canWarp(presetId))
    throw Error("Unsupported cartridge or warp: " + presetId);
  if (busy.has(core)) throw Error("Warp in progress");
  busy.add(core);
  try {
    const hit = cache.get(presetId);
    if (hit) return await core.restore(hit);
    const act = Number(presetId[0]),
      seq = act === 1 ? masks : password(act),
      target = targets[presetId] ?? seq.length;
    const stops =
      act === 1
        ? Object.entries(targets).filter(([, frame]) => frame <= target)
        : [[presetId, target] as const];
    const prior = stops.filter(([id]) => cache.has(id)).at(-1);
    if (prior) await core.restore(cache.get(prior[0])!);
    else await core.reset();
    for (const [id, end] of stops) {
      if (core.frame >= end) continue;
      let start = performance.now();
      while (core.frame < end) {
        core.step(seq[core.frame]);
        if (performance.now() - start > 24) {
          await new Promise((resolve) => setTimeout(resolve, 0));
          start = performance.now();
        }
      }
      const d = core.debug({ full: false }),
        room = readStage(d, true);
      if (
        room.act !== act ||
        room.substage !== Number(id[2]) ||
        (act === 1 && room.stageId !== id) ||
        !d.oam.some((s) => s.visible && s.y >= 42)
      )
        throw Error("Warp verification failed: " + id);
      cache.set(id, core.save());
    }
  } finally {
    busy.delete(core);
  }
}
