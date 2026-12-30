import type { RemasterFrameState } from "../shared";
const canvas = document.querySelector<HTMLCanvasElement>("#hud")!,
  ctx = canvas.getContext("2d")!;
let last = "";
export function hud(
  state: RemasterFrameState | undefined,
  source: HTMLCanvasElement,
  pixel: boolean,
) {
  const h = state?.hud;
  canvas.hidden = !h || state?.presentationMode !== "stage3d";
  if (canvas.hidden || !h) return;
  if (pixel) {
    last = "";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0, 256, 42, 0, 0, 1280, 210);
    return;
  }
  const key = JSON.stringify(h);
  if (key === last) return;
  last = key;
  const bg = ctx.createLinearGradient(0, 0, 1280, 210);
  bg.addColorStop(0, "#07131f");
  bg.addColorStop(0.52, "#14283a");
  bg.addColorStop(1, "#080d19");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 210);
  const cyan = "#57f6ed",
    gold = "#ffce7a";
  function text(
    s: string,
    x: number,
    y: number,
    size = 32,
    color = "#f1f7ff",
    width = 300,
  ) {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px Consolas,monospace";
    ctx.fillText(s, x, y, width);
  }
  function bar(
    x: number,
    y: number,
    w: number,
    value: number | null,
    max: number | null,
    color: string,
  ) {
    for (let i = 0; i < 16; i++) {
      const on = value != null && max && (value / max) * 16 > i;
      ctx.shadowColor = color;
      ctx.shadowBlur = on ? 10 : 0;
      ctx.fillStyle = on ? color : "#304050";
      ctx.fillRect(x + (i * w) / 16, y, w / 16 - 5, 18);
    }
    ctx.shadowBlur = 0;
  }
  text("ACT " + h.stageLabel, 26, 54, 40, cyan, 240);
  text("SCORE " + String(h.score).padStart(7, "0"), 290, 52);
  text("TIME " + h.time, 620, 52, 34, gold);
  text("× " + h.lives, 845, 52);
  text(
    h.unverified?.includes("swordLevel")
      ? "龍剣  —"
      : h.swordLevel === 2
        ? "⚔ 強化龍剣"
        : "⚔ 龍剣",
    1000,
    52,
    34,
    gold,
  );
  text("RYU", 28, 119, 32, cyan);
  text(h.bossName || "BOSS", 28, 181, 30, "#ff828d", 172);
  bar(214, 95, 598, h.heroHp, h.heroMaxHp, cyan);
  bar(214, 157, 598, h.bossHp, h.bossMaxHp, "#ff475f");
  text(
    {
      none: "◇",
      shuriken: "✦",
      windmill: "✵",
      fire_dragon: "龍",
      fire_wheel: "炎",
      vacuum_wave: "雷",
      invincible_wheel: "輪",
    }[h.ninpoType],
    845,
    153,
    66,
    gold,
  );
  text("NINPO  " + h.ninpo + "/" + h.ninpoMax, 944, 120, 31, gold);
  bar(944, 157, 320, h.ninpo, h.ninpoMax, gold);
  ctx.fillStyle = cyan;
  ctx.fillRect(0, 206, 1280, 4);
}
