import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { zipSync } from "fflate";
import { createCore } from "./index";
import { loadCartridge } from "../cartridge";
import { localPath } from "../cartridge/local";
import { adapterFor } from "./ng3";
import { NG3, sampleSprite } from "../shared";
import { parseReplay, record } from "../replay";
import script from "../../replays/ng3-act1-1-smoke.json";
it("accepts nullable boss HP and rejects invalid replay checkpoint types", () => {
  const checkpoint = {
    frame: 1,
    stage: "1-1A",
    mode: "stage3d",
    bossHp: null,
    sword: 1,
    ninpoType: "shuriken",
  };
  const check = (bossHp: unknown) =>
    parseReplay({ ...script, checkpoints: [{ ...checkpoint, bossHp }] }, NG3);
  expect(check(null).replay.checkpoints).toEqual([checkpoint]);
  expect(check(0).replay.checkpoints?.[0].bossHp).toBe(0);
  expect(() => check("0")).toThrow();
});

it("ZIP, malformed header and RLE", async () => {
  const bytes = readFileSync("public/roms/thwaite.nes");
  expect((await loadCartridge(zipSync({ "a.nes": bytes }))).sha256).toBe(
    (await loadCartridge(bytes)).sha256,
  );
  await expect(loadCartridge(bytes.subarray(0, 30))).rejects.toThrow();
  const m = Uint8Array.of(0, 1, 1, 128, 0, 255);
  expect(parseReplay(record(NG3, m), NG3).masks).toEqual(m);
  expect(() => parseReplay({ ...script, frames: 2 }, NG3)).toThrow();
  expect(() => parseReplay(script, "wrong")).toThrow();
});
it("NG3 raster, ownership, audio and deterministic restore", async () => {
  const c = await createCore(await loadCartridge(readFileSync(localPath))),
    a = adapterFor(NG3)!;
  expect(c.cartridge.sha256).toBe(NG3);
  const { masks } = parseReplay(script, NG3);
  let save!: ReturnType<typeof c.save>,
    peak = 0;
  const refs: string[] = [];
  let hud = "";
  function fingerprint() {
    return (
      Buffer.from(c.rgba).toString("base64") +
      Buffer.from(c.debug().ram).toString("base64") +
      Buffer.from(c.audio.buffer).toString("base64")
    );
  }
  for (let i = 0; i < 1050; i++) {
    c.step(masks[i]);
    if (c.frame === 775) save = c.save();
    if (c.frame > 775 && c.frame <= 805) refs.push(fingerprint());
    if (c.frame < 680) continue;
    const d = c.debug(),
      s = a.read(d);
    const mask = Array.from({ length: 8 }, (_, y) =>
      Array.from(
        c.rgba.subarray(((17 + y) * 256 + 24) * 4, ((17 + y) * 256 + 64) * 4),
      )
        .filter((_, i) => i % 4 !== 3)
        .map((x) => (x > 0 ? 1 : 0)),
    )
      .map((a) =>
        a.reduce(
          (v, b, i) => (i % 3 ? v : v + Number(!!(b || a[i + 1] || a[i + 2]))),
          "",
        ),
      )
      .join("");
    if (!hud) hud = mask;
    expect(mask).toBe(hud);
    expect(d.lines[20].x).toBe(256);
    expect(d.lines[40].banks[0]).toBe(0);
    expect(d.lines[50].banks[0]).toBeGreaterThanOrEqual(66);
    expect(d.lines[50].scrollY).toBe(190);
    expect(s.presentationMode).toBe("stage3d");
    expect(
      [
        ...s.rawSprites.map((o) => o.index),
        ...s.entities
          .filter((e) => e.isSpecializedModel)
          .flatMap((e) => e.oamIndices),
        ...s.hero!.oamIndices,
      ].sort(),
    ).toEqual(
      d.oam
        .filter((o) => o.visible)
        .map((o) => o.index)
        .sort(),
    );
    for (const v of c.audio) peak = Math.max(peak, Math.abs(v));
    if (c.frame === 785) {
      expect(sampleSprite(d, d.oam[4]).length).toBe(128);
      expect(s.hero?.oamIndices.length).toBe(8);
      expect(s.playfield.length).toBeGreaterThan(900);
      const t = s.playfield.find((t) => t.semantic === "rock")!,
        pixels = d.sampleTile(t.tile, t.y);
      expect(pixels.length).toBe(64);
      expect(Math.max(...pixels)).toBeGreaterThan(0);
      expect(d.rgb[d.lines[t.y].palette[t.palette * 4 + 1]]).toBeTypeOf(
        "number",
      );
    }
  }
  expect(peak).toBeGreaterThan(0.01);
  const hash = await c.hash();
  await c.restore(JSON.parse(JSON.stringify(save)));
  for (let i = 775; i < 1050; i++) {
    c.step(masks[i]);
    if (i < 805) expect(fingerprint() === refs[i - 775]).toBe(true);
  }
  expect(await c.hash()).toBe(hash);
}, 60000);

import { createFallbackFrameState } from "./ng3";
import showcase from "../../replays/ng3-act1-1-showcase.json";
import regression from "../../replays/ng3-regression.json";
import { scanRoms } from "../cartridge/library";
const games = scanRoms();

it("rejects invalid magic, empty ZIP and mismatched ROM", async () => {
  await expect(loadCartridge(new Uint8Array(32))).rejects.toThrow(/header/);
  await expect(
    loadCartridge(zipSync({ "readme.txt": new Uint8Array() })),
  ).rejects.toThrow(/header/);
  const cart = await loadCartridge(readFileSync("public/roms/thwaite.nes"));
  expect(() => parseReplay(showcase, cart.sha256)).toThrow(/ROM/);
  const c = await createCore(cart);
  c.step(8);
  await expect(c.restore({ ...c.save(), romSha256: NG3 })).rejects.toThrow(
    /mismatch/,
  );
  const state = c.save(),
    masks = Uint8Array.of(0, 3, 3, 128, 129, 0);
  const result = parseReplay(
    JSON.parse(JSON.stringify(record(cart.sha256, masks, state))),
    cart.sha256,
  );
  expect(result.masks).toEqual(masks);
  expect(result.replay.initialState).toEqual(state);
});

it.each([
  ...games,
  { name: "Robo-Ninja Climb", mapper: 3, file: "", sha256: "" },
])(
  "Mapper $mapper / $name renders and falls back",
  async (g) => {
    const cart = await loadCartridge(
      readFileSync(
        g.file ? "public/roms/" + g.file : "temp/NES/games/Robo-Ninja Climb.nes",
      ),
    );
    expect(cart.mapper).toBe(g.mapper);
    if (g.sha256) expect(cart.sha256).toBe(g.sha256);
    const c = await createCore(cart);
    for (let i = 0; i < (g.name === "annalog" ? 300 : 30); i++) c.step();
    expect(new Set(new Uint32Array(c.rgba.buffer)).size).toBeGreaterThan(2);
    const d = c.debug(),
      s = createFallbackFrameState(d);
    expect(s.playfield.length).toBeGreaterThanOrEqual(960);
    expect(s.rawSprites).toEqual(d.oam.filter((o) => o.visible));
    expect(s.presentationMode).toBe("voxel-fallback");
    expect(s.hero).toBeNull();
  },
  15000,
);

it("showcase partitions visible sprites and preserves distinctive CHR", async () => {
  const c = await createCore(await loadCartridge(readFileSync(localPath)));
  const adapter = adapterFor(NG3)!;
  let previous: ReturnType<typeof c.debug> | undefined;
  for (const mask of parseReplay(showcase, NG3).masks) {
    c.step(mask);
    if (c.frame < 680) continue;
    const d = c.debug(),
      s = adapter.read(d, previous);
    previous = d;
    const owned = [s.hero!, ...s.entities]
      .filter((e) => e.isSpecializedModel)
      .flatMap((e) => e.oamIndices);
    expect([...owned, ...s.rawSprites.map((o) => o.index)].sort()).toEqual(
      d.oam
        .filter((o) => o.visible)
        .map((o) => o.index)
        .sort(),
    );
    const f = c.frame;
    if ([680, 775, 785, 840, 1050, 1102, 1200].includes(f)) {
      const field = s.playfield.filter((t) => t.clipTop >= 50);
      const check = (
        id: number,
        palette: number,
        semantic: string,
        y?: number,
      ) => {
        const cells = field.filter(
          (t) =>
            t.tile === id &&
            t.palette === palette &&
            (y === undefined || t.y === y),
        );
        expect(
          cells.length,
          `F${f} tile ${id.toString(16)} palette ${palette}`,
        ).toBeGreaterThan(0);
        expect([...new Set(cells.map((t) => t.semantic))]).toEqual([semantic]);
      };
      const floor = field.filter((t) => t.y >= 210);
      expect(floor.length).toBeGreaterThanOrEqual(128);
      expect(floor.every((t) => t.semantic === "rock" && t.palette === 1)).toBe(
        true,
      );
      check(0xc0, 3, "steel");
      check(0xb6, 3, "steel");
      check(0xb6, 2, "lab");
      check(0x90, 2, "wall");
      check(0x84, 3, "pipe");
      check(0xc3, 3, "pipe");
      if (f === 680) {
        check(0x80, 3, "steel");
        check(0x84, 1, "wall");
        check(0xc1, 3, "pipe", 98);
        check(0xd9, 3, "pipe");
        expect(
          field.some((t) => t.semantic === "pipe" && t.palette === 1),
        ).toBe(false);
      }
      if (f >= 775 && f <= 1102) {
        check(0xc3, 1, "pipe", 130);
        check(0xbe, 1, "pipe", 138);
        check(0xc3, 3, "pipe", 194);
      }
      if (f === 1102) {
        check(0xe0, 3, "specimen");
        check(0xa0, 1, "wall", 194);
        check(0xa2, 1, "wall", 202);
      }
      if (f === 1200) {
        const deck = field.filter(
          (t) => t.x >= 126 && (t.y === 194 || t.y === 202),
        );
        expect(deck).toHaveLength(34);
        expect(
          deck.every((t) => t.semantic === "rock" && t.palette === 1),
        ).toBe(true);
        check(0xb4, 1, "rock", 194);
        check(0x9b, 1, "rock", 202);
        check(0xa0, 3, "pipe");
        check(0x8f, 2, "wall");
        check(0xe0, 3, "specimen");
      }
    }
    if (f === 680 || f === 1050) {
      const tiles = s.playfield;
      for (const [id, semantic] of (f === 680
        ? [
            [0xac, "door"],
            [0xb1, "door"],
            [0x9c, "rock"],
            [0xc0, "steel"],
            [0xf6, "lab"],
            [0xc3, "pipe"],
            [0xfc, "sky"],
            [0xff, "sky"],
          ]
        : [
            [0x40, "specimen"],
            [0x41, "specimen"],
            [0xe0, "specimen"],
            [0xca, "chamber"],
          ]) as [number, string][])
        expect(
          tiles.some((t) => t.tile === id && t.semantic === semantic),
        ).toBe(true);
      expect(
        tiles
          .filter(
            (t) =>
              t.clipTop >= 42 && !d.sampleTile(t.tile, t.clipTop).some(Boolean),
          )
          .every((t) => t.semantic === "sky"),
      ).toBe(true);
    }
    if (f === 775)
      expect(s.hud).toMatchObject({
        stageLabel: "1-1A",
        heroHp: 16,
        heroMaxHp: 16,
        ninpo: 10,
        ninpoMax: 40,
        lives: 2,
      });
    if (f === 785)
      expect(s.entities.find((e) => e.kind === "guard")).toMatchObject({
        facing: -1,
        hp: 1,
      });
    if (f === 788 || f === 827) {
      const actor = s.entities.find(
        (e) => e.kind === (f === 788 ? "explosion" : "ninpo_shuriken"),
      )!;
      expect(actor.isSpecializedModel).toBe(false);
      expect(actor.oamIndices.length).toBeGreaterThan(0);
      expect(
        actor.oamIndices.every((i) => s.rawSprites.some((o) => o.index === i)),
      ).toBe(true);
      expect(s.events.map((e) => e.type).sort()).toEqual(
        f === 788 ? ["hit", "kill"] : ["break", "pickup"],
      );
    }
    if (f === 814 || f === 991) {
      expect(s.hero?.action).toBe(f === 814 ? "hang" : "climb");
      expect(s.hero?.oamIndices.length).toBeGreaterThanOrEqual(4);
    }
  }
  expect(await c.hash()).toBe(showcase.checkpoints.at(-1)?.hash);
  await c.reset();
  for (const mask of parseReplay(regression, NG3).masks) {
    c.step(mask);
    if (c.frame === 900)
      expect(adapter.read(c.debug()).hero).toMatchObject({
        action: "crouch",
        oamIndices: expect.arrayContaining([expect.any(Number)]),
      });
    if (c.frame === 930) expect(adapter.read(c.debug()).hero?.facing).toBe(-1);
  }
}, 60000);
it("routes synthetic HUD signatures for every room, including pause and missing HUD", async () => {
  const core = await createCore(await loadCartridge(readFileSync(localPath)));
  core.step();
  const d = core.debug({ full: false }),
    adapter = adapterFor(NG3)!;
  d.ram[0x17] = 0;
  d.ram[0x18] = 64;
  const page = d.lines[20].nametables[1];
  const themes = [
    "lab",
    "canyon",
    "forest",
    "cavern",
    "factory",
    "fortress",
    "ark",
  ];
  for (const paused of [false, true]) {
    d.ram[0x6d] = paused ? 3 : 0;
    page.fill(0xff);
    expect(adapter.read(d).presentationMode).toBe("stage3d");
    for (let act = 1; act <= 7; act++) {
      const last = act === 1 ? 2 : act === 7 ? 6 : 3;
      for (let sub = 1; sub <= last; sub++) {
        for (const suffix of act === 1 && sub === 1 ? ["A", "B"] : [""]) {
          d.ram[0x5f] =
            act === 1 ? (sub === 2 ? 3 : suffix === "B" ? 1 : 0) : 255;
          page[854] = act;
          page[856] = sub;
          page[857] = suffix ? suffix.charCodeAt(0) - 55 : 255;
          const s = adapter.read(d);
          expect(s.stageId).toBe(act + "-" + sub + suffix);
          expect(s.theme).toBe(themes[act - 1]);
          expect(s.presentationMode).toBe("stage3d");
          expect(s.phase).toBe(paused ? "paused" : "playing");
          expect(s.isBossRoom).toBe(act === 7 ? sub >= 4 : sub === last);
        }
      }
    }
  }
  for (const [a, b] of [
    [80, 82],
    [4, 6],
    [76, 78],
  ]) {
    d.ram[0x17] = a;
    d.ram[0x18] = b;
    expect(adapter.read(d).presentationMode).toBe("theater");
  }
});
