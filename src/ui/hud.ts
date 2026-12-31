import type { RemasterFrameState } from "../shared";
import { blackPalette } from "../remaster/black";
const canvas = document.querySelector<HTMLCanvasElement>("#hud")!,
  ctx = canvas.getContext("2d")!;
let last = "";
export function hud(
  state: RemasterFrameState | undefined,
  source: HTMLCanvasElement,
  pixel: boolean,
) {
  if (state && blackPalette(state.debug)) {
    canvas.hidden = true;
    last = "";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  const h = state?.hud;
  canvas.hidden = !h || state?.presentationMode !== "stage3d";
  if (canvas.hidden || !h) {
    last = "";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  if (pixel) {
    last = "";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0, 256, 42, 0, 0, 1280, 210);
    return;
  }
  const key = state.stageId + state.isBossRoom + JSON.stringify(h);
  if (key === last) return;
  last = key;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cyan = "#57f6ed",
    gold = "#ffce7a";
  const boss =
    state.isBossRoom &&
    h.bossHp !== null &&
    h.bossName &&
    !h.unverified?.includes("bossHp") &&
    !h.unverified?.includes("bossName");
  function icon(x: number, y: number, kind: string, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (kind === "life") {
      ctx.moveTo(-17, 8);
      ctx.lineTo(-12, -9);
      ctx.lineTo(0, -16);
      ctx.lineTo(12, -9);
      ctx.lineTo(17, 8);
      ctx.lineTo(0, 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#08202b";
      ctx.fillRect(-10, -4, 20, 6);
    } else if (kind === "sword") {
      ctx.rotate(0.74);
      ctx.moveTo(-3, 7);
      ctx.lineTo(-3, -13);
      ctx.lineTo(4, -22);
      ctx.lineTo(3, 7);
      ctx.fill();
      ctx.fillRect(-10, 6, 20, 3);
      ctx.fillRect(-2, 8, 4, 10);
    } else if (kind === "vacuum_wave") {
      ctx.moveTo(6, -18);
      ctx.lineTo(-13, 4);
      ctx.lineTo(0, 4);
      ctx.lineTo(-5, 18);
      ctx.lineTo(14, -4);
      ctx.lineTo(1, -4);
      ctx.fill();
    } else if (kind === "fire_dragon") {
      ctx.moveTo(0, -18);
      ctx.bezierCurveTo(0, -3, -22, 0, -8, 14);
      ctx.bezierCurveTo(14, 24, 18, -2, 0, -18);
      ctx.fill();
    } else if (kind !== "none") {
      const count = kind === "windmill" ? 3 : kind === "shuriken" ? 4 : 6;
      for (let i = 0; i < count; i++) {
        ctx.rotate((Math.PI * 2) / count);
        ctx.moveTo(-4, -3);
        ctx.lineTo(4, -18);
        ctx.lineTo(4, -3);
      }
      ctx.fill();
      if (kind.endsWith("wheel")) {
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if ((state.act === 1 && state.theme === "lab") || state.act === 2 || state.act === 3 || state.stageId === "4-1A") {
    ctx.save();
    ctx.shadowColor = "#010611";
    ctx.shadowBlur = 6;
    function gauge(
      x: number,
      hp: number | null,
      max: number | null,
      color: string,
      reverse: boolean,
    ) {
      ctx.save();
      ctx.translate(x, 32);
      ctx.transform(1, 0, reverse ? 0.78 : -0.78, 1, 0, 0);
      ctx.fillStyle = "rgba(4,14,24,.43)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, 476, 29);
      ctx.strokeRect(0, 0, 476, 29);
      ctx.shadowColor = color;
      ctx.shadowBlur = 9;
      for (let i = 0; i < 16; i++) {
        const n = reverse ? 15 - i : i;
        ctx.fillStyle =
          hp !== null && max && hp * 16 > n * max
            ? color
            : "rgba(165,190,208,.18)";
        ctx.fillRect(7 + i * 29, 6, 26, 17);
      }
      ctx.restore();
    }
    const unknown =
      h.unverified?.includes("heroHp") || h.unverified?.includes("heroMaxHp");
    gauge(58, unknown ? null : h.heroHp, h.heroMaxHp, "#98faff", false);
    text(unknown ? "RYU ?" : "RYU", 39, 99, 29, cyan);
    text("ACT " + h.stageLabel, 166, 99, 26);
    text("SCORE " + String(h.score).padStart(6, "0"), 335, 99, 26);
    text("TIME " + h.time, 570, 58, 29, gold);
    icon(57, 136, "life", cyan);
    text(String(h.lives), 87, 145, 26);
    icon(183, 136, "sword", gold);
    text(
      h.unverified?.includes("swordLevel") ? "?" : "LV" + h.swordLevel,
      210,
      145,
      26,
      gold,
    );
    icon(321, 136, h.ninpoType, cyan);
    text("NINPO " + h.ninpo + "/" + h.ninpoMax, 350, 145, 26, cyan);
    if (boss) {
      gauge(746, h.bossHp, h.bossMaxHp, "#ff514c", true);
      ctx.textAlign = "right";
      text(h.bossName!, 1241, 101, 29, "#ff9684");
    }
    ctx.restore();
    return;
  }
  const bg = ctx.createLinearGradient(0, 0, 1280, 210);
  bg.addColorStop(0, "#07131f");
  bg.addColorStop(0.52, "#14283a");
  bg.addColorStop(1, "#080d19");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 210);

  function text(
    s: string,
    x: number,
    y: number,
    size = 32,
    color = "#f1f7ff",
    width = 300,
  ) {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px Arial,'Microsoft YaHei','PingFang SC',sans-serif";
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
  text("SCORE " + String(h.score).padStart(6, "0"), 290, 52);
  text("TIME " + h.time, 620, 52, 34, gold);
  icon(847, 41, "life", cyan);
  text(String(h.lives), 877, 52);
  icon(990, 41, "sword", gold);
  text(
    h.unverified?.includes("swordLevel")
      ? "?"
      : h.swordLevel === 2
        ? "強化龍剣"
        : "龍剣",
    1020,
    52,
    34,
    gold,
  );
  text("RYU", 28, 119, 32, cyan);
  if (boss) text(h.bossName!, 28, 181, 30, "#ff828d", 172);
  bar(214, 95, 598, h.heroHp, h.heroMaxHp, cyan);
  if (boss) bar(214, 157, 598, h.bossHp, h.bossMaxHp, "#ff475f");
  icon(867, 141, h.ninpoType, gold);
  text("NINPO  " + h.ninpo + "/" + h.ninpoMax, 944, 120, 31, gold);
  bar(944, 157, 320, h.ninpo, h.ninpoMax, gold);
  ctx.fillStyle = cyan;
  ctx.fillRect(0, 206, 1280, 4);
}
