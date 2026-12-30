import { adapterFor } from "../emulator/ng3";
import type { RemasterFrameState as State } from "../shared";
import type { EmulatorCore, SaveState } from "../shared";
import {
  WARP_PRESETS as list,
  canWarp,
  warpToPreset,
} from "../emulator/ng3/warps";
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
    b.title = canWarp(id) ? "首次进入需要生成快照" : "到达关卡后解锁";
  }
  visits.clear();
}
function visible(s: State) {
  if (
    s.phase !== "playing" ||
    s.presentationMode !== "stage3d" ||
    !s.hero?.oamIndices.length ||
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
  if (visits.has(id) || !buttons.has(id) || !visible(s)) {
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
  const bosses =
    "螳螂机甲 夜潜兽 大黄金虫 沙噬巨虫 隼龙克隆体 变异福斯特 克兰西Ⅰ 克兰西Ⅱ 最终核心".split(
      " ",
    );
  for (let act = 1; act <= 7; act++) {
    const row = document.createElement("div");
    for (const section of act === 1
      ? ["1A", "1B", "1C", "2"]
      : act === 7
        ? ["1", "2", "3", "4", "5", "6"]
        : ["1", "2", "3"]) {
      const id = act + "-" + section,
        boss =
          act === 1
            ? section === "2"
            : act === 7
              ? +section >= 4
              : section === "3";
      const p = list?.find(
        (p) =>
          p.id === id ||
          (p.act === act && String(p.substage) + (p.section ?? "") === section),
      );
      const b = document.createElement("button");
      b.textContent = id + (boss ? " · " + bosses.shift() : "");
      buttons.set(id, b);
      b.dataset.warp = id;
      b.title = canWarp(id) ? "首次进入需要生成快照" : "到达关卡后解锁";
      b.onclick = () =>
        !visits.has(id) && !canWarp(id)
          ? (document.getElementById("warn")!.textContent =
              id + " 到达关卡后解锁")
          : run(async (core) => {
              const visited = visits.get(id);
              if (visited) return core.restore(visited);
              if (!p || !canWarp(id)) return;
              const before = core.save();
              b.textContent = "正在生成快照 " + id;
              try {
                await warpToPreset(core, id);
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
                b.textContent = p.label;
              }
            });
      row.append(b);
    }
    document.getElementById("warps")!.append(row);
  }
}
