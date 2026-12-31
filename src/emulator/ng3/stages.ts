import { forestRooms, isForest } from "./act3";
import { canyonRooms, isCanyon } from "./act2";
import { equipment, labRooms, isLab } from "./act1";
import type { EmulatorDebugSnapshot, HudState, Theme } from "../../shared";

// Room assignments follow the design table. Verify against each boss's
// entrance trace before deriving actor slots, HP or phase events.
export const acts: Record<
  number,
  { theme: Theme; last: number; bosses: Record<number, string> }
> = {
  1: { theme: "lab", last: 2, bosses: { 2: "螳螂机甲" } },
  2: { theme: "canyon", last: 3, bosses: { 3: "夜潜兽" } },
  3: { theme: "forest", last: 3, bosses: { 3: "大黄金虫" } },
  4: { theme: "cavern", last: 3, bosses: { 3: "沙噬巨虫" } },
  5: { theme: "factory", last: 3, bosses: { 3: "隼龙克隆体" } },
  6: { theme: "fortress", last: 3, bosses: { 3: "变异福斯特" } },
  7: {
    theme: "ark",
    last: 6,
    bosses: { 4: "克兰西一形态", 5: "克兰西二形态", 6: "黄泉方舟最终核心" },
  },
};
export function readStage(d: EmulatorDebugSnapshot, playing: boolean) {
  const table = playing ? d.lines[20]?.nametables[1] : undefined;
  // $5F drives door_enter two frames before the HUD changes.
  // Only accept a complete preceding label during that handoff.
  const r = d.ram,
    lab = playing && isLab(r),
    canyon = playing && isCanyon(r),
    forest = playing && isForest(r),
    previousLabRoom =
      lab && r[95] >= 1 && r[95] <= 3 &&
      table?.[854] === 1 && table[855] === 24 &&
      table[856] === 1 && table[857] === 10 + r[95] - 1,
    previousCanyonRoom =
      canyon && r[95] >= 5 && r[95] <= 9 &&
      table?.[854] === 2 && table[855] === 24 &&
      table[856] === (r[95] === 5 ? 1 : 2) &&
      table[857] === 10 + Math.max(0, r[95] - 6),
    previousForestRoom =
      forest && r[95] >= 11 && r[95] <= 15 &&
      table?.[854] === 3 && table[855] === 24 &&
      table[856] === (r[95] === 11 ? 1 : 2) &&
      table[857] === 10 + Math.max(0, r[95] - 12),
    room = forest
      ? forestRooms[(previousForestRoom ? r[95] - 1 : Math.min(15, r[95])) - 10]
      : canyon
        ? canyonRooms[(previousCanyonRoom ? r[95] - 1 : Math.min(9, r[95])) - 4]
        : lab
          ? labRooms[previousLabRoom ? r[95] - 1 : Math.min(3, r[95])]
          : null;
  const chapter = forest
    ? acts[3]
    : canyon
      ? acts[2]
      : lab
        ? acts[1]
        : table && acts[table[854]];
  const act = forest ? 3 : canyon ? 2 : lab ? 1 : chapter ? table![854] : null;
  const substage = room
    ? Number(room[2])
    : chapter && table![856] >= 1 && table![856] <= chapter.last
      ? table![856]
      : null;
  const suffix = table?.[857];
  const section = room
    ? (room[3] ?? null)
    : act === 2 && substage === 1 && r[0x5f] === 4
      ? null
      : substage && suffix !== undefined && suffix >= 10 && suffix <= 11
        ? String.fromCharCode(55 + suffix)
        : null;
  const stageId = substage ? act + "-" + substage + (section ?? "") : "unknown";
  const bossName = substage && !(forest && r[95] === 16) ? (chapter!.bosses[substage] ?? null) : null;
  // During the diver tally $CD remains spendable energy. The nametable
  // latches the bonus counter ($C8..CA) on a different cadence.
  let ninpo = r[0xcd];
  if (
    (room === "2-3" || room === "3-3A") &&
    !r[0xa8] &&
    r[0xbf] &&
    table?.[904] === 0x21
  ) {
    const h = table[901],
      t = table[902],
      u = table[903];
    if (h <= 9 && t <= 9 && u <= 9) ninpo = 100 * h + 10 * t + u;
  }

  // The legacy HUD shares a glyph. Hero and replay keep the actual trajectory.
  const equipped = equipment[r[0x9f]] ?? "none";
  const hud: HudState = {
    act,
    substage,
    section,
    stageLabel: stageId,
    lives: r[0xc4],
    score: (r[0xc0] * 1000 + r[0xc1] * 100 + r[0xc2] * 10 + r[0xc3]) * 100,
    time: r[0xc5] * 100 + r[0xc6] * 10 + r[0xc7],
    ninpo,
    ninpoMax: r[0xce],
    heroHp: r[0xa7],
    heroMaxHp: 16,
    swordLevel: r[0xa9] ? 2 : 1,
    ninpoType: equipped === "fire_up" ? "fire_dragon" : equipped,
    bossName,
    bossHp: (lab || canyon || forest) && bossName ? r[0xa8] : null,
    bossMaxHp: (lab || canyon || forest) && bossName ? 16 : null,
    ...(!(lab || canyon || forest) && bossName
      ? {
          unverified: ["bossName", "bossHp", "bossMaxHp"] as (
            "bossName" | "bossHp" | "bossMaxHp"
          )[],
        }
      : {}),
  };
  return {
    act,
    substage,
    section,
    stageId,
    hud,
    theme: chapter?.theme ?? (playing ? "lab" : ("theater" as Theme)),
    isBossRoom: bossName !== null,
  };
}
