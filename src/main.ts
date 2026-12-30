import "./ui/style.css";
import { el, inspect } from "./ui/debug";
import { createCore } from "./emulator";
import showcase from "../replays/ng3-act1-1-showcase.json";
import { adapterFor, createFallbackFrameState } from "./emulator/ng3";
import { loadCartridge } from "./cartridge";
import { parseReplay, record } from "./replay";
import type {
  EmulatorCore,
  EmulatorDebugSnapshot,
  RemasterFrameState,
  SaveState,
} from "./shared";
import { stage } from "./remaster";
Object.assign(window, { fc: { createCore, loadCartridge } });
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
  saved: { data: SaveState; kills: number } | undefined;
const warn = (e: unknown) =>
  (el("warn").textContent = e instanceof Error ? e.message : String(e));
stage(canvas("gl"), nes, () => {
  if (render && !busy) draw();
})
  .then((r) => {
    render = r;
    draw();
  })
  .catch((e) => warn("3D 初始化失败，原版仍可用 " + e));
let audio: AudioContext | undefined,
  gain: GainNode | undefined,
  next = 0,
  muted = false;
function sound() {
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.connect(audio.destination);
    volume();
  }
  if (audio.state === "suspended") void audio.resume();
}
function volume() {
  if (gain) gain.gain.value = muted ? 0 : +input("volume").value / 100;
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
  const b = audio.createBuffer(1, samples.length, 44100),
    s = audio.createBufferSource();
  b.getChannelData(0).set(samples);
  s.buffer = b;
  s.playbackRate.value = speed();
  s.connect(gain);
  next = Math.max(next, audio.currentTime + 0.012);
  if (next > audio.currentTime + 0.2) return;
  s.start(next);
  next += b.duration / speed();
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
function controls() {
  return Array.from(held.values()).reduce((v, b) => v | (1 << b), 0);
}
function lights() {
  for (const b of pad)
    b.classList.toggle(
      "lit",
      !!((replay ? mask : controls()) & (1 << Number(b.dataset.bit))),
    );
}
addEventListener("keydown", (e) => {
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

  const mode =
    state?.presentationMode ?? (voxel ? "voxel-fallback" : "theater");
  el("mode").textContent =
    mode === "theater"
      ? "CRT 剧场"
      : mode === "stage3d"
        ? "ACT 1-1A　/　PBR"
        : "CHR 体素";
  if (el("screens").dataset.view !== "2")
    render?.(
      debug,
      state ?? (voxel ? createFallbackFrameState(debug) : undefined),
      voxel,
      (+input("yaw").value * Math.PI) / 180,
      (+input("pitch").value * Math.PI) / 180,
      +input("zoom").value / 100,
      close,
      debug.frame - lastPickup,
    );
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
}
function refresh() {
  lastPickup = -Infinity;
  debug = core!.debug();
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
  core.step(mask);
  const prev = replay && idx === 1 ? undefined : debug;
  debug = core.debug();
  state = adapterFor(core.cartridge.sha256)?.read(debug, prev);
  if (audible) queue(core.audio);
  const events = state?.events.map((e) => e.type) ?? [];
  if (events.includes("pickup")) lastPickup = debug.frame;
  kills += events.filter((e) => e === "kill").length;
  if (!replay) return;
  const h = state?.hero;
  const status: Record<string, unknown> = {
    frame: idx,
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
  if (idx === replay.masks.length) playing = false;
}
let last = performance.now(),
  debt = 0;
const speed = () => parseFloat(input("speed").value);
async function run(task: () => Promise<void>, clear = true) {
  if (busy) return;
  busy = true;
  if (clear) warn("");
  try {
    await task();
  } catch (e) {
    playing = false;
    warn(e);
  } finally {
    busy = false;
    if (clear) {
      last = performance.now();
      debt = 0;
    }
    draw();
  }
}
function tick(now: number) {
  requestAnimationFrame(tick);
  if (!busy && playing && core) {
    debt += Math.min(100, now - last) * 0.06 * speed();
    if (debt >= 1)
      void run(async () => {
        while (debt >= 1 && playing) {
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
async function openCart(data: string | File, title: string) {
  protect();
  let blob: Blob;
  if (typeof data === "string") {
    const res = await fetch(data);
    if (!res.ok || res.headers.get("content-type")?.includes("text/html"))
      throw Error("未找到卡带，请拖入本地 .nes 或 .zip");
    blob = await res.blob();
  } else blob = data;
  const cart = await loadCartridge(blob);
  core = await createCore(cart);
  voxel = false;
  el("voxel").textContent = "CHR 体素";
  leave();
  saved = undefined;
  refresh();
  playing = true;
  el("title").textContent = title + "　 /　Mapper " + cart.mapper;
}
el("local").hidden = !import.meta.env.DEV;
el("local").onclick = () =>
  run(() => openCart("/__local-rom/ng3", "忍者龙剑传 3 · 黄泉方舟"));
const library = el<HTMLSelectElement>("library");
fetch("/roms/manifest.json")
  .then((r) => r.json())
  .then((list) => {
    for (const item of list)
      library.add(new Option(item.title + " · M" + item.mapper, item.url));
  })
  .catch(warn);
library.onchange = () => {
  const url = library.value,
    title = library.selectedOptions[0].text.split(" ·")[0];
  library.selectedIndex = 0;
  if (url) void run(() => openCart(url, title));
};
async function restart(target = 0) {
  if (!core) return;
  protect();
  const init = replay?.replay.initialState;
  if (init) await core.restore(init);
  else await core.reset();
  idx = kills = passed = mask = 0;
  refresh();
  while (idx < target && replay) {
    await advance();
    if (idx % 120 === 0) {
      el("status").textContent = "还原中 " + idx + " / " + target;
      await new Promise((r) => setTimeout(r, 0));
    }
  }
}
el("demo").onclick = () =>
  run(async () => {
    protect();
    if (core?.cartridge.sha256 !== showcase.romSha256) {
      if (!import.meta.env.DEV)
        throw Error("请先拖入《忍者龙剑传 3》本地卡带，再点击示范回放");
      await openCart("/__local-rom/ng3", "忍者龙剑传 3 · 黄泉方舟");
    }
    replay = parseReplay(showcase, core!.cartridge.sha256);
    await restart();
    playing = true;
  });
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
function bind(id: string, task: () => void | Promise<void>) {
  el(id).onclick = () =>
    run(async () => {
      if (!core) throw Error("请先载入卡带");
      await task();
    });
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
seek.onchange = () =>
  run(async () => {
    playing = false;
    await restart(+seek.value);
  });
seek.oninput = () => {
  playing = false;
  el("count").textContent = seek.value + " / " + seek.max;
};
bind("save", () => {
  saved = { data: core!.save(), kills };
  warn("已存盘 F" + core!.frame);
});
bind("load", async () => {
  protect();
  if (!saved) throw Error("暂无存盘");
  leave();
  await core!.restore(saved.data);
  kills = saved.kills;
  refresh();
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
    close = id === "close";
    input("zoom").value = close ? "360" : "100";
    input("yaw").value = close ? "10" : "0";
    input("pitch").value = close ? "6" : "0";
    draw();
  };
el("voxel").onclick = () => {
  voxel = !voxel;
  el("voxel").textContent = voxel ? "CRT 剧场" : "CHR 体素";
  draw();
};
el<HTMLDetailsElement>("debug").ontoggle = draw;
