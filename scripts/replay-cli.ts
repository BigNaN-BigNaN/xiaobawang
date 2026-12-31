import fs from "node:fs";
import assert from "node:assert/strict";
import { PNG } from "pngjs";
import { loadCartridge } from "../src/cartridge";
import { scanRoms } from "../src/cartridge/library";
import { localPath } from "../src/cartridge/local";
import { createCore } from "../src/emulator";
import { adapterFor } from "../src/emulator/ng3";
import { parseReplay } from "../src/replay";
import type { EmulatorDebugSnapshot } from "../src/shared";
const args = process.argv.slice(2),
  dir = ".verify/phase1/";
fs.mkdirSync(dir, { recursive: true });
function option(name: string) {
  return args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
}
function png(name: string, data: Uint8Array) {
  fs.writeFileSync(
    dir + name + ".png",
    PNG.sync.write({ width: 256, height: 240, data: Buffer.from(data) } as PNG),
  );
}
async function smoke() {
  const list = scanRoms();
  for (const g of [...list, { name: "robo", mapper: 3, file: "", sha256: "" }]) {
    const cart = await loadCartridge(
      fs.readFileSync(
        g.file ? "public/roms/" + g.file : "temp/NES/games/Robo-Ninja Climb.nes",
      ),
    );
    assert.equal(cart.mapper, g.mapper);
    if (g.sha256) assert.equal(g.sha256, cart.sha256);
    const c = await createCore(cart);
    let best = 0,
      frame = 0;
    for (let i = 1; i <= 420; i++) {
      c.step();
      if (i % 30 === 0) {
        const colors = new Set(new Uint32Array(c.rgba.buffer)).size;
        if (colors > best) {
          best = colors;
          frame = i;
          png(g.name, c.rgba);
        }
      }
    }
    console.log(g.name, cart.mapper, frame, best, await c.hash());
    assert(best > 2);
  }
}
async function replay() {
  const cart = await loadCartridge(
      fs.readFileSync(option("--rom") ?? localPath),
    ),
    c = await createCore(cart),
    a = adapterFor(cart.sha256);
  const { masks, replay } = parseReplay(
    JSON.parse(fs.readFileSync(args[0], "utf8").replace(/^\uFEFF/, "")),
    cart.sha256,
  );
  if (replay.initialState) await c.restore(replay.initialState);
  const dump =
    option("--dump-frames")
      ?.split(/[,\s]+/)
      .map(Number) ?? [];
  const audit = args.includes("--audit-act1"),
    audit2 = args.includes("--audit-act2"),
    seen = new Set<string>(),
    tiles = new Map<string, Set<string>>();
  let prev: EmulatorDebugSnapshot | undefined,
    phase = "",
    kills = 0,
    peak = 0,
    samples = 0;
  for (let f = 1; f <= masks.length; f++) {
    c.step(masks[f - 1]);
    for (const v of c.audio) {
      peak = Math.max(peak, Math.abs(v));
      samples++;
    }
    const d = c.debug(),
      s = a?.read(d, prev);
    if (audit2 && d.frame === 12990)
      assert(s?.act === 3 && s.phase === "playing");
    if (
      (audit && d.frame >= 680 && d.frame <= 5999) ||
      (audit2 && d.frame >= 1000 && d.frame <= 12674)
    ) {
      assert(s);
      const expected = audit2
        ? f < 3276
          ? "2-1"
          : f < 3937
            ? "2-2A"
            : f < 5967
              ? "2-2B"
              : f < 10538
                ? "2-2C"
                : f < 11386
                  ? "2-2D"
                  : "2-3"
        : d.frame < 1970
          ? "1-1A"
          : d.frame < 4196
            ? "1-1B"
            : d.frame < 4930
              ? "1-1C"
              : "1-2";
      assert.equal(s.presentationMode, "stage3d", String(d.frame));
      assert.equal(s.stageId, expected, String(d.frame));
      for (const actor of s.entities) {
        assert.notEqual(actor.kind, "unknown", String(d.frame));
        seen.add(expected + " " + actor.typeId.toString(16) + " " + actor.kind);
      }
      if (audit && (d.frame === 5101 || d.frame === 5106))
        assert(
          s.boss?.parts?.some(
            (a) =>
              a.slot === 22 &&
              a.kind === "boss_projectile" &&
              a.oamIndices.length > 0,
          ),
        );
      for (const t of s.playfield) {
        assert.notEqual(t.semantic, "unknown");
        const key = expected + " " + t.semantic;
        if (!tiles.has(key)) tiles.set(key, new Set());
        tiles
          .get(key)!
          .add(
            (audit2 ? t.bank + ":" : "") +
              t.palette +
              "/" +
              (t.tile & 255).toString(16),
          );
      }
      if (audit && d.frame === 5069) assert.equal(s.boss?.hitFlash, 6);
      if (audit && d.frame === 5488) assert.equal(s.boss?.hp, 0);
    }
    prev = d;
    if (dump.includes(f)) png(String(f), c.rgba);
    const events: string[] = s?.events.map((e) => e.type) ?? [];
    kills += events.filter((e) => e === "kill").length;
    const status = {
      frame: f,
      stage: s?.stageId,
      mode: s?.presentationMode,
      bossHp: s?.hud?.bossHp ?? null,
      sword: s?.hero?.swordLevel,
      ninpoType: s?.hero?.ninpoType,
      phase: s?.phase ?? "unknown",
      action: s?.hero?.action,
      hp: s?.hero?.hp,
      score: s?.hero ? s.score : undefined,
      x: s?.hero?.x,
      y: s?.hero?.y,
      worldX: s?.hero ? s.worldX : undefined,
      kills,
    };
    const checks = replay.checkpoints?.filter((v) => v.frame === f) ?? [];
    if (
      phase !== status.phase ||
      events.length ||
      checks.length ||
      f === masks.length
    )
      console.log(JSON.stringify({ ...status, events }));
    phase = status.phase;
    for (const check of checks)
      for (const [key, value] of Object.entries(check)) {
        if (key === "event") assert(events.includes(String(value)));
        else
          assert.equal(
            key === "hash"
              ? await c.hash()
              : status[key as keyof typeof status],
            value,
            "frame " + f + " " + key,
          );
      }
    if (args.includes("--probe") && dump.includes(f))
      fs.writeFileSync(
        dir + f + ".json",
        JSON.stringify({
          ram: Array.from(d.ram),
          oam: d.oam,
          lines: d.lines.map(({ x, y, scrollY, banks }) => ({
            x,
            y,
            scrollY,
            banks,
          })),
          entities: s?.entities,
          hero: s?.hero,
          grid: s?.playfield,
        }),
      );
  }
  if (audit || audit2) {
    console.log([...seen].sort().join("\n"));
    for (const [key, set] of tiles) console.log(key, [...set].sort().join(" "));
  }
  console.log(
    "PASS",
    replay.checkpoints?.length ?? 0,
    "samples",
    samples,
    "peak",
    peak,
    "SHA256",
    await c.hash(),
  );
}
if (args.includes("--smoke")) await smoke();
else await replay();
