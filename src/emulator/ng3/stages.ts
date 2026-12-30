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
  const r = d.ram,
    lab = playing && isLab(r),
    room = lab ? labRooms[Math.min(3, r[0x5f])] : null;
  const chapter = lab ? acts[1] : table && acts[table[854]];
  const act = lab ? 1 : chapter ? table![854] : null;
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
  const bossName = substage ? (chapter!.bosses[substage] ?? null) : null;

  const hud: HudState = {
    act,
    substage,
    section,
    stageLabel: stageId,
    lives: r[0xc4],
    score: (r[0xc0] * 1000 + r[0xc1] * 100 + r[0xc2] * 10 + r[0xc3]) * 100,
    time: r[0xc5] * 100 + r[0xc6] * 10 + r[0xc7],
    ninpo: r[0xcd],
    ninpoMax: r[0xce],
    heroHp: r[0xa7],
    heroMaxHp: 16,
    swordLevel: r[0xa9] ? 2 : 1,
    ninpoType: equipment[r[0x9f]] ?? "none",
    bossName,
    bossHp: lab && bossName ? r[0xa8] : null,
    bossMaxHp: lab && bossName ? 16 : null,
    ...(!lab && bossName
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
