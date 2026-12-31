import { renderedFrame } from "./rendered";
import { NES } from "@nesjs/core";
import { NG3 } from "../shared";
import type {
  Cartridge,
  EmulatorCore,
  EmulatorDebugSnapshot,
  Raster,
  SaveState,
} from "../shared";
import { digest } from "../cartridge";
export async function createCore(cart: Cartridge): Promise<EmulatorCore> {
  const core = new Core(cart);
  await core.reset();
  return core;
}
import { pack, unpack, encode } from "./snapshot";

function equalBytes(a: Uint8Array, b: ArrayLike<number>) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
class Core implements EmulatorCore {
  constructor(readonly cartridge: Cartridge) {}
  private nes!: NES;
  private count = 0;
  private rgb: number[] = [];
  private samples: number[] = [];
  private lines: Raster[] = [];
  private displayOam?: Uint8Array;
  private readonly rasterOam = new Uint8Array(256);
  rgba: Uint8Array = new Uint8Array(256 * 240 * 4);
  audio: Float32Array = new Float32Array();
  get frame() {
    return this.count;
  }
  async reset() {
    const n = (this.nes = new NES({ audioSampleRate: 44100 }));
    this.count = 0;
    this.displayOam = undefined;
    this.lines = [];
    this.rgba = new Uint8Array(245760);
    this.audio = new Float32Array();
    n.setRenderer({ renderFrame: (data) => (this.rgba = data) });
    n.setAudioInterface({
      outputSample: (x) => this.samples.push(x / 32768),
      flushFrame() {},
    });
    await n.loadROM(new Uint8Array(this.cartridge.bytes));
    // Isolate the version-pinned core's private raster data here. ppuRead clocks A12!
    const { ppu: p, mapper: m } = n as any;
    this.rgb = n.getPalette().map((c) => c & 0xffffff);
    // Snapshot physical tables lazily. Mirrored pages share one immutable
    // copy until a PPU write. Never call ppuRead (MMC3 A12 side effects).
    const pages = new Map<number[], Uint8Array>();
    const write = m.ppuWrite.bind(m);
    m.ppuWrite = (addr: number, value: number) => {
      const a = addr & 0x3fff;
      if (a >= 0x2000 && a < 0x3f00) pages.delete(m["nt" + ((a >> 10) & 3)]);
      write(addr, value);
    };
    function page(t: number[]) {
      let copy = pages.get(t);
      if (!copy) {
        copy = Uint8Array.from(t);
        pages.set(t, copy);
      }
      return copy;
    }
    const clock = p.clockLine.bind(p);
    p.clockLine = (y: number) => {
      if (y >= 0 && y < 240) {
        // Door exits clear OAM during vblank, after the last visible line.
        if (y === 239 && p.spritesOn && this.cartridge.sha256 === NG3) {
          this.rasterOam.set(p.OAM);
          this.displayOam = this.rasterOam;
        }
        const v = p.loopyV,
          prev = this.lines[y - 1];
        const x = (((v & 31) + (v & 1024 ? 32 : 0) - 2) & 63) * 8 + p.loopyX;
        const scrollY =
          (((v >> 5) & 31) * 8 +
            ((v >> 12) & 7) +
            (v & 2048 ? 240 : 0) -
            y +
            480) %
          480;
        const banks =
          prev && prev.banks.every((b, i) => m.chr_map[i] === b * 1024)
            ? prev.banks
            : Array.from(m.chr_map as number[], (b) => b / 1024);
        if (!y) pages.clear();
        const old = prev?.nametables;
        const nametables =
          old &&
          pages.get(m.nt0) === old[0] &&
          pages.get(m.nt1) === old[1] &&
          pages.get(m.nt2) === old[2] &&
          pages.get(m.nt3) === old[3]
            ? old
            : [page(m.nt0), page(m.nt1), page(m.nt2), page(m.nt3)];
        this.lines[y] = {
          y,
          x,
          scrollY,
          banks,
          bg: p.bgpattern ? 256 : 0,
          sprite: p.sprpattern ? 256 : 0,
          height: p.spritesize ? 16 : 8,
          palette:
            prev && equalBytes(prev.palette, p.pal)
              ? prev.palette
              : p.pal.slice(),
          nametables,
        };
      }
      clock(y);
    };
  }
  step(mask = 0) {
    if (!Number.isInteger(mask) || mask < 0 || mask > 255)
      throw Error("invalid button mask");
    this.samples.length = 0;
    this.lines = [];
    this.nes.setInput(1, mask);
    const ram = (this.nes as any).cpuram.wram;
    const before = ram[0x5f];
    this.displayOam = undefined;
    this.nes.runFrame();
    const forestDoor = before >= 10 && before <= 14 && !ram[0x17] &&
      (ram[0x18] === 0x28 || ram[0x18] === 0x2a);
    if (ram[0x5f] !== before + 1 || !(before === 2 || (before >= 4 && before <= 8) || forestDoor))
      this.displayOam = undefined;
    this.count++;
    this.audio = Float32Array.from(this.samples);
  }
  debug({ full = true }: { full?: boolean } = {}): EmulatorDebugSnapshot & {
    [renderedFrame]: Uint8Array;
  } {
    const { mapper: m, ppu: p, cpuram, cpu } = this.nes as any;
    const oam = this.displayOam ?? p.OAM;
    const lines = this.lines,
      chr = m.cram || m.haschrram ? Uint8Array.from(m.cram ?? m.chr) : m.chr;
    const chrBanks = Array.from(m.chr_map as number[], (v) => v / 1024);
    return {
      [renderedFrame]: this.rgba,
      frame: this.frame,
      ram: Uint8Array.from(cpuram.wram),
      cpu: !full ? {} : { ...cpu.getCPUState() },
      ppu: !full
        ? {}
        : (Object.fromEntries(
            Object.entries(p).filter(
              ([, v]) => typeof v === "number" || typeof v === "boolean",
            ),
          ) as Record<string, number | boolean>),
      oam: Array.from({ length: 64 }, (_, index) => {
        const k = index * 4,
          y = oam[k] + 1;
        return {
          index,
          y,
          x: oam[k + 3],
          attr: oam[k + 2],
          tile: oam[k + 1],
          height: p.spritesize ? 16 : 8,
          visible: (this.displayOam !== undefined || p.spritesOn) && y < 240,
        };
      }),
      rgb: full ? this.rgb.slice() : this.rgb,
      palette: Uint8Array.from(p.pal),
      nametables: full
        ? [m.nt0, m.nt1, m.nt2, m.nt3].map((t) => Uint8Array.from(t))
        : [],
      chrBanks,
      lines,
      sampleTile(tile, y) {
        const bank = (lines[y]?.banks ?? chrBanks)[tile >> 6],
          base = bank * 1024 + (tile & 63) * 16;
        return Uint8Array.from({ length: 64 }, (_, i) => {
          const a = base + (i >> 3),
            s = 7 - (i & 7);
          return ((chr[a] >> s) & 1) | (((chr[a + 8] >> s) & 1) << 1);
        });
      },
    };
  }
  save(): SaveState {
    return {
      version: 2,
      frame: this.frame,
      romSha256: this.cartridge.sha256,
      memory: pack(
        this.nes,
        this.frame,
        this.rgba,
        this.audio,
        this.lines,
        this.displayOam,
      ),
    };
  }
  async restore(s: SaveState) {
    if (s.romSha256 !== this.cartridge.sha256)
      throw Error("state ROM/version mismatch");
    if (s.version === 2) {
      const restored = unpack(this.nes, s.frame, s.memory);
      this.rgba = restored.rgba;
      this.audio = restored.audio;
      this.lines = restored.lines;
      this.displayOam = restored.displayOam;
      this.count = s.frame;
      return;
    }
    if (s.version !== 1) throw Error("state ROM/version mismatch");
    await this.reset();
    for (const input of s.inputs) this.step(input);
    if (
      s.memory !== undefined &&
      encode(this.nes.createBinarySaveState()) !== s.memory
    )
      throw Error("state diverged");
  }
  hash() {
    const state = this.nes.createBinarySaveState(),
      b = new Uint8Array(state.length + this.rgba.length);
    b.set(state);
    b.set(this.rgba, state.length);
    return digest(b);
  }
}
