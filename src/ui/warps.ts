import { playfieldBlack } from "../remaster/black";
import presets from "./portals.json";
import { gunzipSync, strToU8 } from "fflate";
import { NG3 } from "../shared";
import { adapterFor } from "../emulator/ng3";
import type { RemasterFrameState as State } from "../shared";
import type { EmulatorCore, SaveState } from "../shared";
import {
  WARP_PRESETS as list,
  canWarp,
  warpToPreset,
} from "../emulator/ng3/warps";
async function enter(core: EmulatorCore, id: string) {
  if (!(id in presets)) return warpToPreset(core, id);
  if (core.cartridge.sha256 !== NG3) throw Error("Unsupported cartridge");
  const { frame, mask, data } = presets[id as keyof typeof presets];
  const bytes = gunzipSync(strToU8(atob(data), true));
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  await core.restore({
    version: 2,
    romSha256: NG3,
    frame,
    memory: btoa(binary),
  });
  // Rebuild screen, audio and scanline state using the user's cartridge.
  core.step(mask);
}
const visits = new Map<string, SaveState>();
const buttons = new Map<string, HTMLButtonElement>();
let last = -1,
  room = "",
  stable = 0;
export function resetVisits(clear: boolean) {
  last = -1;
  room = "";
  stable = 0;
  if (!clear) return;
  for (const id of visits.keys()) {
    const b = buttons.get(id)!;
    b.classList.remove("on");
    b.title =
      id in presets
        ? "直达预设实机帧"
        : canWarp(id)
          ? "首次进入需要生成快照"
          : "到达关卡后解锁";
  }
  visits.clear();
}
export function visible(s: State) {
  if (
    s.phase !== "playing" ||
    s.presentationMode !== "stage3d" ||
    !s.hero ||
    (s.act === 3 && playfieldBlack(s)) ||
    (!s.hero.oamIndices.length &&
      !(
        s.act === 3 &&
        (s.hero.hp ?? 0) > 0 &&
        s.isBossRoom &&
        s.boss?.parts?.some(
          (a) => a.kind === "boss_beetle" && a.oamIndices.length,
        )
      )) ||
    (s.isBossRoom && !(s.boss && s.boss.hp > 0))
  )
    return false;
  const pal = s.debug.lines[120]?.palette ?? s.debug.palette;
  let lit = false;
  for (let i = 1; i < 16; i++)
    if (i % 4 && s.debug.rgb[pal[i] & 63] !== 0) {
      lit = true;
      break;
    }
  if (!lit) return false;
  const tiles = s.playfield;
  // Share this frame's lazy tile scan with the renderer.
  Object.defineProperty(s, "playfield", { value: tiles, configurable: true });
  let n = 0;
  for (const t of tiles)
    if (
      t.y >= s.splitY &&
      t.y < 240 &&
      t.x >= 0 &&
      t.x < 256 &&
      t.semantic !== "sky" &&
      t.semantic !== "hud" &&
      (s.act !== 1 ||
        t.semantic === "rock" ||
        t.semantic === "steel" ||
        t.semantic === "wall") &&
      ++n >= 16
    )
      return true;
  return false;
}
export function observeVisit(core: EmulatorCore, s: State) {
  const id = s.stageId;
  if (
    (s.act !== null && s.act >= 2 && s.act <= 3 && canWarp(id)) ||
    visits.has(id) ||
    !buttons.has(id) ||
    !visible(s)
  ) {
    stable = 0;
    return;
  }
  stable = room === id && last + 1 === s.frame ? stable + 1 : 1;
  room = id;
  last = s.frame;
  if (stable >= 12) remember(core, id);
}
function remember(core: EmulatorCore, id: string) {
  const b = buttons.get(id);
  if (!b || visits.has(id)) return;
  visits.set(id, core.save());
  b.classList.add("on");
  b.title = "返回首次到达的实机帧";
}
export function portals(
  run: (task: (core: EmulatorCore) => Promise<void>) => void,
) {
  for (let act = 1; act <= 7; act++) {
    const row = document.createElement("div");
    for (const section of act === 1
      ? ["1A", "1B", "1C", "2"]
      : act === 2
        ? ["1", "2A", "2B", "2C", "2D", "3"]
        : act === 3
          ? list.filter((p) => p.act === act).map((p) => p.id.slice(2))
          : act === 7
            ? ["1", "2", "3", "4", "5", "6"]
            : ["1", "2", "3"]) {
      const id = act + "-" + section;
      const p = list.find((p) => p.id === id);
      const bossName =
        act === 7
          ? ["克兰西Ⅰ", "克兰西Ⅱ", "最终核心"][+section - 4]
          : p?.bossName;
      const b = document.createElement("button");
      const label = id + (p?.isBoss ? " · " + bossName : "");
      b.textContent = label;
      buttons.set(id, b);
      b.dataset.warp = id;
      b.title =
        id in presets
          ? "直达预设实机帧"
          : canWarp(id)
            ? "首次进入需要生成快照"
            : "到达关卡后解锁";
      b.onclick = () =>
        !visits.has(id) && !canWarp(id)
          ? (document.getElementById("warn")!.textContent =
              id + " 到达关卡后解锁")
          : run(async (core) => {
              const visited = visits.get(id);
              if (visited) return core.restore(visited);
              if (!p || !canWarp(id)) return;
              const before = core.save();
              b.textContent =
                (id in presets ? "正在传送 " : "正在生成快照 ") + id;
              try {
                await enter(core, id);
                const result = adapterFor(core.cartridge.sha256)?.read(
                  core.debug({ full: false }),
                );
                if (!result || result.stageId !== id || !visible(result))
                  throw Error("传送点画面尚未就绪 " + id);
                remember(core, id);
              } catch (e) {
                await core.restore(before);
                throw e;
              } finally {
                b.textContent = label;
              }
            });
      row.append(b);
    }
    document.getElementById("warps")!.append(row);
  }
}
