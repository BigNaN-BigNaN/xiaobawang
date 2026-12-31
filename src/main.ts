import { connect, audioStats } from "./ui/audio";
import { resource, offline } from "./ui/resources";
import { hud } from "./ui/hud";
import type { LibraryRom } from "./cartridge/library";
declare const __ROMS__: LibraryRom[];
const libraryItems = __ROMS__;
import { portals, observeVisit, resetVisits } from "./ui/warps";
const perf = {
  renderer: "",
  software: false,
  steps: 0,
  simMs: 0,
  simTotalMs: 0,
  prepMs: 0,
  scriptMs: 0,
  renderMs: 0,
  totalMs: 0,
  maxScriptMs: 0,
  peakFrame: 0,
  peakSimMs: 0,
  peakPrepMs: 0,
  frames: 0,
  ms: 0,
  max: 0,
  fps: 0,
  over12: 0,
};
let sample = performance.now(),
  samples = 0,
  pixel = false;
import "./ui/style.css";
import { el, inspect } from "./ui/debug";
import { createCore } from "./emulator";
import crossing from "../replays/ng3-act1-full.json";
import showcase from "../replays/ng3-act1-1-showcase.json";
import { adapterFor, createFallbackFrameState } from "./emulator/ng3";
import { loadCartridge } from "./cartridge";
import { parseReplay, record } from "./replay";
import type {
  VisualResetReason,
  EmulatorCore,
  EmulatorDebugSnapshot,
  RemasterFrameState,
  SaveState,
} from "./shared";
import { integrity } from "./remaster/integrity";
import { stage, debugRender } from "./remaster";
Object.assign(window, {
  fc: { integrity, debugRender, audioStats, perf, createCore, loadCartridge },
});
const input = (id: string) => el<HTMLInputElement>(id),
  canvas = (id: string) => el<HTMLCanvasElement>(id);
const nes = canvas("nes"),
  ctx = nes.getContext("2d")!,
  img = ctx.createImageData(256, 240),
  seek = input("seek");
let core: EmulatorCore | undefined,
  debug: EmulatorDebugSnapshot | undefined,
  state: RemasterFrameState | undefined,
  render: Awaited<ReturnType<typeof stage>> | undefined;
let lastPickup = -Infinity;
let playing = false,
  busy = false,
  close = false,
  voxel = false,
  mask = 0,
  kills = 0,
  idx = 0,
  passed = 0;
let replay: ReturnType<typeof parseReplay> | undefined,
  recording: { start: SaveState; inputs: number[] } | undefined,
  slots = new Map<string, { data: SaveState; kills: number }>();
const cache = new Map<
  number,
  { data: SaveState; kills: number; passed: number; mask: number }
>();
let cached: typeof replay;

const warn = (e: unknown) =>
  (el("warn").textContent = e instanceof Error ? e.message : String(e));
stage(canvas("gl"), nes, perf)
  .then((r) => {
    render = r;
    addEventListener("pagehide", (e) => {
      if (!e.persisted) r.dispose();
    });
    draw();
  })
  .catch((e) => warn("3D 初始化失败，原版仍可用 " + e));
let audio: AudioContext | undefined,
  gain: GainNode | undefined,
  feed: ((a: Float32Array) => void) | undefined,
  muted = false;
function sound() {
  if (!audio) {
    audio = new AudioContext({ sampleRate: 44100 });
    gain = audio.createGain();
    gain.connect(audio.destination);
    void connect(audio, gain).then((fn) => (feed = fn));
    volume();
  }
  if (audio.state === "suspended") void audio.resume();
}
function volume() {
  if (gain)
    gain.gain.setTargetAtTime(
      muted ? 0 : +input("volume").value / 100,
      audio!.currentTime,
      0.01,
    );
}
input("volume").oninput = volume;
el("mute").onclick = () => {
  muted = !muted;
  volume();
  el("mute").textContent = muted ? "静音" : "声音";
};
function queue(samples: Float32Array) {
  if (!audio || !gain || !samples.length || muted || audio.state !== "running")
    return;
  const rate = speed();
  if (rate === 1) feed?.(samples);
  else {
    const out = new Float32Array(Math.round(samples.length / rate));
    for (let i = 0; i < out.length; i++) out[i] = samples[Math.floor(i * rate)];
    feed?.(out);
  }
}
addEventListener("pointerdown", sound);
const keys: Record<string, number> = {
  KeyJ: 0,
  KeyX: 0,
  KeyK: 1,
  KeyZ: 1,
  ShiftLeft: 2,
  ShiftRight: 2,
  Enter: 3,
  ArrowUp: 4,
  KeyW: 4,
  ArrowDown: 5,
  KeyS: 5,
  ArrowLeft: 6,
  KeyA: 6,
  ArrowRight: 7,
  KeyD: 7,
};
const held = new Map<string | number, number>(),
  pad = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-bit]"));
let capture = -1,
  gameMask = 0;
try {
  const stored = localStorage.getItem("fc.keys");
  if (stored) {
    const parsed = JSON.parse(stored);
    for (const k in keys) delete keys[k];
    Object.assign(keys, parsed);
  }
} catch {}
function labels() {
  el("bindings").replaceChildren();
  ["A", "B", "SELECT", "START", "↑", "↓", "←", "→"].forEach((name, i) => {
    const b = document.createElement("button");
    b.textContent =
      name +
      " · " +
      (i === capture
        ? "按键…"
        : Object.keys(keys)
            .filter((k) => keys[k] === i)
            .join("/") || "未绑定");
    b.onclick = () => {
      capture = i;
      labels();
    };
    el("bindings").append(b);
  });
}
labels();
function poll() {
  gameMask = 0;
  const g = navigator.getGamepads?.().find(Boolean);
  const name = g ? "手柄 · " + g.id : "手柄未连接";
  if (el("gamepad").textContent !== name) el("gamepad").textContent = name;
  if (!g) return;
  [0, 1, 8, 9, 12, 13, 14, 15].forEach((b, i) => {
    if (g.buttons[b]?.pressed) gameMask |= 1 << i;
  });
  const [x, y] = g.axes;
  gameMask |=
    (x < -0.5 ? 64 : x > 0.5 ? 128 : 0) | (y < -0.5 ? 16 : y > 0.5 ? 32 : 0);
}
function controls() {
  let v = gameMask;
  for (const bit of held.values()) v |= 1 << bit;
  if ((core?.frame ?? 0) % 4 >= 2) {
    if (input("turboA").checked) v &= ~1;
    if (input("turboB").checked) v &= ~2;
  }
  return v;
}
function lights() {
  for (const b of pad)
    b.classList.toggle(
      "lit",
      !!((replay ? mask : controls()) & (1 << Number(b.dataset.bit))),
    );
}
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (/^F[1-5]$/.test(e.code)) {
    e.preventDefault();
    if (!e.repeat) {
      input("slot").value = e.code.slice(1);
      el(e.shiftKey ? "load" : "save").click();
    }
    return;
  }
  if (capture >= 0) {
    e.preventDefault();
    if (e.code !== "Escape") {
      for (const k in keys) if (keys[k] === capture) delete keys[k];
      keys[e.code] = capture;
      try {
        localStorage.setItem("fc.keys", JSON.stringify(keys));
      } catch {}
    }
    capture = -1;
    labels();
    return;
  }
  if (playing && /^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.ctrlKey || e.metaKey || e.altKey || !(e.code in keys)) return;
  e.preventDefault();
  sound();
  held.set(e.code, keys[e.code]);
  lights();
});
addEventListener("keyup", (e) => {
  held.delete(e.code);
  lights();
});
addEventListener("blur", () => {
  held.clear();
  lights();
});
for (const b of pad) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    held.set(e.pointerId, +b.dataset.bit!);
    lights();
  };
  b.onlostpointercapture = (e) => {
    held.delete(e.pointerId);
    lights();
  };
}
function draw() {
  el("play").textContent = playing ? "暂停" : "播放";
  if (!core || !debug) return;
  img.data.set(core.rgba);
  ctx.putImageData(img, 0, 0);

  hud(state, nes, pixel);
  const mode =
    state?.presentationMode ?? (voxel ? "voxel-fallback" : "theater");
  el("mode").textContent =
    mode === "theater"
      ? "CRT 剧场"
      : mode === "stage3d"
        ? "ACT " + state?.stageId + " / PBR"
        : "CHR 体素";
  const renderMs =
    el("screens").dataset.view === "2"
      ? 0
      : (render?.(
          debug,
          state ?? (voxel ? createFallbackFrameState(debug) : undefined),
          voxel,
          (+input("yaw").value * Math.PI) / 180,
          (+input("pitch").value * Math.PI) / 180,
          +input("zoom").value / 100,
          close,
          debug.frame - lastPickup,
        ) ?? 0);
  lights();
  seek.disabled = !replay;
  seek.max = String(replay?.masks.length ?? 1);
  seek.value = String(idx);
  el("count").textContent = replay
    ? idx + " / " + replay.masks.length
    : core.frame + " 帧";
  el("status").textContent = [
    replay ? "看他玩" : recording ? "录制中" : "实时",
    state?.phase ?? "通用",
    state?.hero?.action,
    "击杀 " + kills,
    "分数 " + (state?.score ?? "—"),
    replay
      ? "断点通过 " + passed + "/" + (replay.replay.checkpoints?.length ?? 0)
      : "",
  ]
    .filter(Boolean)
    .join("　");
  el("rec").textContent = recording ? "停止并导出 JSON" : "● 开始录制";
  el("rec").classList.toggle("on", !!recording);
  el("voxel").hidden = !!state;
  if (el<HTMLDetailsElement>("debug").open) inspect(debug, state);
  return renderMs;
}
function snapshot(c: EmulatorCore) {
  return c.debug({ full: voxel || el<HTMLDetailsElement>("debug").open });
}
function refresh(reason: VisualResetReason) {
  render?.resetVisuals(reason);
  resetVisits(false);
  feed?.(new Float32Array());

  lastPickup = -Infinity;
  debug = snapshot(core!);
  state = adapterFor(core!.cartridge.sha256)?.read(debug);
}
async function advance(audible = false) {
  if (!core) return;
  if (replay && idx >= replay.masks.length) {
    playing = false;
    return;
  }
  mask = replay ? replay.masks[idx++] : controls();
  recording?.inputs.push(mask);
  const start = performance.now();
  core.step(mask);
  const prev = replay && idx === 1 ? undefined : debug;
  debug = snapshot(core);
  const room = state?.stageId;
  state = adapterFor(core.cartridge.sha256)?.read(debug, prev);
  // Door and stage-clear events depend on the outgoing frame. Preserve them
  // for replay checks while the renderer starts with a clean room snapshot.
  const frameEvents = state?.events;
  if (room !== state?.stageId) {
    render?.resetVisuals("stage_change");
    state = adapterFor(core.cartridge.sha256)?.read(debug);
    lastPickup = -Infinity;
  }
  if (state) render?.observe(state);
  if (state) observeVisit(core, state);
  if (audible) {
    perf.simTotalMs += performance.now() - start;
    perf.steps++;
  }

  if (audible) queue(core.audio);
  const events = frameEvents?.map((e) => e.type) ?? [];
  if (events.includes("pickup")) lastPickup = debug.frame;
  kills += events.filter((e) => e === "kill").length;
  if (!replay) return;
  const h = state?.hero;
  const status: Record<string, unknown> = {
    frame: idx,
    stage: state?.stageId,
    mode: state?.presentationMode,
    bossHp: state?.hud?.bossHp ?? null,
    sword: h?.swordLevel,
    ninpoType: h?.ninpoType,
    phase: state?.phase ?? "unknown",
    action: h?.action,
    hp: h?.hp,
    x: h?.x,
    y: h?.y,
    score: h ? state?.score : undefined,
    worldX: h ? state?.worldX : undefined,
    kills,
  };
  for (const check of replay.replay.checkpoints ?? []) {
    if (check.frame !== idx) continue;
    for (const [k, v] of Object.entries(check)) {
      if (
        k === "event"
          ? !events.includes(v as (typeof events)[number])
          : (k === "hash" ? await core.hash() : status[k]) !== v
      )
        throw Error("断点失败 F" + idx + " " + k);
    }
    passed++;
  }
  if (idx % 300 === 0) {
    cache.set(idx, { data: core.save(), kills, passed, mask });
    if (cache.size > 48) cache.delete(cache.keys().next().value!);
  }
  if (idx === replay.masks.length) playing = false;
}
let last = performance.now(),
  debt = 0;
const speed = () => parseFloat(input("speed").value);
let pending = Promise.resolve();
let queued = 0;
function run(task: () => Promise<void>, clear = true) {
  queued++;
  busy = true;
  pending = pending
    .then(() => execute(task, clear))
    .catch((e) => {
      playing = false;
      warn(e);
    })
    .finally(() => {
      busy = --queued > 0;
    });
  return pending;
}
async function execute(task: () => Promise<void>, clear: boolean) {
  const begin = performance.now();
  if (!clear) {
    perf.simTotalMs = perf.steps = 0;
  }
  if (clear) warn("");
  try {
    await task();
  } catch (e) {
    playing = false;
    warn(e);
  } finally {
    if (clear) {
      last = performance.now();
      debt = 0;
      sample = last;
      samples = 0;
      perf.fps = 0;
    }
    const prepStart = performance.now();
    const renderMs = draw();
    if (!clear) {
      perf.renderMs = renderMs ?? 0;
      const end = performance.now();
      perf.totalMs = perf.ms = end - begin;
      perf.simMs = perf.simTotalMs / Math.max(1, perf.steps);
      perf.prepMs = end - prepStart - perf.renderMs;
      perf.scriptMs = perf.simMs + perf.prepMs;
      if (perf.scriptMs > perf.maxScriptMs) {
        perf.maxScriptMs = perf.scriptMs;
        perf.peakFrame = core?.frame ?? 0;
        perf.peakSimMs = perf.simMs;
        perf.peakPrepMs = perf.prepMs;
      }
      perf.max = Math.max(perf.max, perf.ms);
      perf.frames++;
      if (perf.scriptMs > 12) perf.over12++;
      samples++;
      if (end - sample >= 1000) {
        perf.fps = (samples * 1000) / (end - sample);
        sample = end;
        samples = 0;
      }
    }
  }
}
function tick(now: number) {
  requestAnimationFrame(tick);
  poll();
  if (!busy && playing && core) {
    const rate = speed();
    // Bound catch-up work without skipping any emulated inputs.
    debt += Math.max(0, Math.min(100, now - last)) * 0.06 * rate;
    const limit = Math.ceil(2 * rate);
    if (debt >= limit + 1) debt = limit + (debt % 1);
    // At 60 Hz, sub-ms timestamp jitter can alternate a double step with
    // an idle callback. Carry the fractional balance across the next tick.
    const steady =
      rate === 1 &&
      Math.abs(now - last - 1000 / 60) < 1 &&
      debt >= 0.94 &&
      debt < 2.06;
    const steps = steady ? 1 : Math.floor(debt);
    if (steps > 0)
      void run(async () => {
        for (let i = 0; i < steps && playing; i++) {
          debt--;
          await advance(true);
        }
      }, false);
  }
  last = now;
}
requestAnimationFrame(tick);
function leave() {
  idx = kills = passed = mask = 0;
  replay = undefined;
  playing = false;
}
function protect() {
  if (recording) throw Error("请先停止并导出录制");
}
const library = el<HTMLSelectElement>("library");
const hasLocalNg3 = !offline || Boolean(offline["/__local-rom/ng3"]);
async function openCart(data: string | File, title: string) {
  protect();
  let blob: Blob;
  if (typeof data === "string") {
    const res = await resource(data);
    if (!res.ok || res.headers.get("content-type")?.includes("text/html"))
      throw Error("未找到卡带，请拖入本地 .nes 或 .zip");
    blob = await res.blob();
  } else blob = data;
  const cart = await loadCartridge(blob);
  core = await createCore(cart);
  resetVisits(true);
  voxel = false;
  el("voxel").textContent = "CHR 体素";
  leave();
  slots.clear();
  refresh("cartridge_change");
  playing = true;
  el("title").textContent = title + "　 /　Mapper " + cart.mapper;
  library.value = typeof data === "string" ? data : "";
  if (
    typeof data !== "string" &&
    !state &&
    /忍者龙剑传|ninja\s*gaiden/i.test(title)
  ) {
    warn(
      "当前为非适配改版（已降级为通用 CRT），请切换或载入 [Peacock Wang](JP)[ACT](2Mb) 版本以开启 2.5D PBR 高清重制",
    );
  }
}
el("local").hidden = !hasLocalNg3;
el("local").onclick = () =>
  run(() => openCart("/__local-rom/ng3", "忍者龙剑传 3 · 黄泉方舟"));
if (hasLocalNg3)
  library.add(new Option("忍者龙剑传 3 · 黄泉方舟 · M4", "/__local-rom/ng3"));
for (const item of libraryItems)
  library.add(new Option(item.title + " · M" + item.mapper, item.url));
void run(async () => {
  if (hasLocalNg3)
    try {
      await openCart("/__local-rom/ng3", "忍者龙剑传 3 · 黄泉方舟");
      return;
    } catch {
      library.querySelector('option[value="/__local-rom/ng3"]')?.remove();
      el("local").hidden = true;
    }
  if (libraryItems.length)
    await openCart(libraryItems[0].url, libraryItems[0].title);
});
library.onchange = () => {
  const url = library.value;
  if (!url) return;
  const title =
    url === "/__local-rom/ng3"
      ? "忍者龙剑传 3 · 黄泉方舟"
      : library.selectedOptions[0].text.split(" ·")[0];
  void run(() => openCart(url, title));
};
async function restart(target = 0, seeking = false) {
  if (!core) return;
  protect();
  if (cached !== replay) {
    cache.clear();
    cached = replay;
  }
  const start = Math.max(0, ...[...cache.keys()].filter((i) => i <= target));
  const cp = cache.get(start);
  const init = cp?.data ?? replay?.replay.initialState;
  if (init) await core.restore(init);
  else await core.reset();
  idx = kills = passed = mask = 0;
  if (cp) {
    idx = start;
    kills = cp.kills;
    passed = cp.passed;
    mask = cp.mask;
  }
  refresh(seeking ? "seek" : init ? "restore" : "reset");
  while (idx < target && replay) {
    await advance();
    if (idx % 120 === 0) {
      el("status").textContent = "还原中 " + idx + " / " + target;
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}
function demo(script: typeof crossing | typeof showcase) {
  return run(async () => {
    protect();
    if (core?.cartridge.sha256 !== showcase.romSha256) {
      if (!hasLocalNg3)
        throw Error("请先拖入《忍者龙剑传 3》本地卡带，再点击示范回放");
      await openCart("/__local-rom/ng3", "忍者龙剑传 3 · 黄泉方舟");
    }
    replay = parseReplay(script, core!.cartridge.sha256);
    await restart();
    playing = true;
  });
}
el("demo").onclick = () => demo(showcase);
el("crossing").onclick = () => demo(crossing);
function file(f?: File) {
  if (!f) return;
  void run(async () => {
    if (!/\.json$/i.test(f.name)) return openCart(f, f.name);
    protect();
    if (!core) throw Error("请先载入对应卡带");
    replay = parseReplay(JSON.parse(await f.text()), core.cartridge.sha256);
    await restart();
    playing = true;
  });
}
for (const [button, id] of [
  ["open", "rom"],
  ["watch", "json"],
]) {
  el(button).onclick = () => input(id).click();
  input(id).onchange = () => {
    file(input(id).files?.[0]);
    input(id).value = "";
  };
}
addEventListener("dragover", (e) => e.preventDefault());
addEventListener("drop", (e) => {
  e.preventDefault();
  file(e.dataTransfer?.files[0]);
});
function bind(id: string, task: (slot: string) => void | Promise<void>) {
  el(id).onclick = () => {
    const slot = input("slot").value;
    return run(async () => {
      if (!core) throw Error("请先载入卡带");
      await task(slot);
    });
  };
}
bind("play", async () => {
  if (replay && idx === replay.masks.length) await restart();
  playing = !playing;
});
bind("step", async () => {
  playing = false;
  await advance();
});
bind("reset", async () => {
  protect();
  leave();
  await restart();
  playing = true;
});
bind("restart", async () => {
  await restart();
  playing = true;
});
seek.onchange = () => {
  const target = +seek.value;
  return run(async () => {
    playing = false;
    await restart(target, true);
    refresh("seek");
  });
};
seek.oninput = () => {
  playing = false;
  el("count").textContent = seek.value + " / " + seek.max;
};
bind("save", (slot) => {
  slots.set(slot, { data: core!.save(), kills });
  warn("已存盘 F" + core!.frame);
});
bind("load", async (slot) => {
  protect();
  const saved = slots.get(slot);
  if (!saved) throw Error("暂无存盘");
  leave();
  await core!.restore(saved.data);
  kills = saved.kills;
  refresh("restore");
});
bind("rec", () => {
  if (!recording) {
    replay = undefined;
    idx = 0;
    recording = { start: core!.save(), inputs: [] };
    playing = true;
    return;
  }
  if (!recording.inputs.length) throw Error("尚未录入帧");
  const json = record(
    core!.cartridge.sha256,
    Uint8Array.from(recording.inputs),
    recording.start,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(json)], { type: "application/json" }),
  );
  a.download = "fc-" + core!.frame + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  recording = undefined;
});
el("layouts")
  .querySelectorAll("button")
  .forEach(
    (b, i) =>
      (b.onclick = () => {
        el("layouts").querySelector(".on")?.classList.remove("on");
        b.classList.add("on");
        el("screens").dataset.view = String(i);
        draw();
      }),
  );
for (const id of ["yaw", "pitch", "zoom"]) input(id).oninput = draw;
for (const id of ["action", "close", "resetCam"])
  el(id).onclick = () => {
    input("portrait").value = "";
    close = id === "close";
    input("zoom").value = close ? "360" : "100";
    input("yaw").value = close ? "10" : "0";
    input("pitch").value = close ? "6" : "0";
    draw();
  };
el("voxel").onclick = () => {
  if (state) return;
  voxel = !voxel;
  if (core) debug = snapshot(core);
  el("voxel").textContent = voxel ? "CRT 剧场" : "CHR 体素";
  draw();
};
el<HTMLDetailsElement>("debug").ontoggle = () => {
  if (core) debug = snapshot(core);
  draw();
};
el("full").onclick = () => el("screens").requestFullscreen().catch(warn);
el("hudMode").onclick = () => {
  pixel = !pixel;
  el("hudMode").textContent = pixel ? "原版像素 HUD" : "高清 HUD";
  draw();
};
input("portrait").onchange = () => {
  const [boss, angle] = input("portrait").value.split("-");
  if (angle && !(boss === "1" ? state?.boss : state?.hero)) {
    input("portrait").value = "";
    warn("当前帧未检测到该角色");
    return;
  }
  close = !!angle;
  input("yaw").value = String(
    Number(angle || 0) *
      (boss === "1" ? (state?.boss?.facing ?? 1) : (state?.hero?.facing ?? 1)),
  );
  input("pitch").value = "0";
  input("zoom").value = close
    ? boss === "1"
      ? "195"
      : state?.hero?.action === "slash"
        ? "255"
        : "480"
    : "100";
  draw();
};
portals((fn) =>
  run(async () => {
    protect();
    if (!core || !state) throw Error("请先载入目标卡带");
    playing = false;
    input("portrait").value = "";
    close = false;
    input("yaw").value = input("pitch").value = "0";
    input("zoom").value = "100";
    await fn(core);
    leave();
    refresh("warp");
    playing = true;
  }),
);
