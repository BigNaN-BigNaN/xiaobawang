import { NES } from "@nesjs/core";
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
function encode(data: Uint8Array) {
  let s = "";
  for (let i = 0; i < data.length; i += 8192)
    s += String.fromCharCode(...data.subarray(i, i + 8192));
  return btoa(s);
}
class Core implements EmulatorCore {
  constructor(readonly cartridge: Cartridge) {}
  private nes!: NES;
  private inputs: number[] = [];
  private samples: number[] = [];
  private lines: Raster[] = [];
  rgba: Uint8Array = new Uint8Array(256 * 240 * 4);
  audio: Float32Array = new Float32Array();
  get frame() {
    return this.inputs.length;
  }
  async reset() {
    const n = (this.nes = new NES({ audioSampleRate: 44100 }));
    this.inputs = [];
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
    const clock = p.clockLine.bind(p);
    p.clockLine = (y: number) => {
      if (y >= 0 && y < 240) {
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
        const nametables =
          prev && y % 8 !== 0 && banks === prev.banks
            ? prev.nametables
            : [m.nt0, m.nt1, m.nt2, m.nt3].map((t) => Uint8Array.from(t));
        this.lines[y] = {
          y,
          x,
          scrollY,
          banks,
          bg: p.bgpattern ? 256 : 0,
          sprite: p.sprpattern ? 256 : 0,
          height: p.spritesize ? 16 : 8,
          palette: Uint8Array.from(p.pal),
          nametables,
        };
      }
      clock(y);
    };
  }
  step(mask = 0) {
    if (!Number.isInteger(mask) || mask < 0 || mask > 255)
      throw Error("invalid button mask");
    this.samples = [];
    this.lines = [];
    this.nes.setInput(1, mask);
    this.nes.runFrame();
    this.inputs.push(mask);
    this.audio = Float32Array.from(this.samples);
  }
  debug(): EmulatorDebugSnapshot {
    const { mapper: m, ppu: p, cpuram, cpu } = this.nes as any;
    const lines = this.lines,
      chr = m.cram ? Uint8Array.from(m.cram) : m.chr;
    const chrBanks = Array.from(m.chr_map as number[], (v) => v / 1024);
    return {
      frame: this.frame,
      ram: Uint8Array.from(cpuram.wram),
      cpu: { ...cpu.getCPUState() },
      ppu: Object.fromEntries(
        Object.entries(p).filter(
          ([, v]) => typeof v === "number" || typeof v === "boolean",
        ),
      ) as Record<string, number | boolean>,
      oam: Array.from({ length: 64 }, (_, index) => {
        const k = index * 4,
          y = p.OAM[k] + 1;
        return {
          index,
          y,
          x: p.OAM[k + 3],
          attr: p.OAM[k + 2],
          tile: p.OAM[k + 1],
          height: p.spritesize ? 16 : 8,
          visible: p.spritesOn && y < 240,
        };
      }),
      rgb: this.nes.getPalette().map((c) => c & 0xffffff),
      palette: Uint8Array.from(p.pal),
      nametables: [m.nt0, m.nt1, m.nt2, m.nt3].map((t) => Uint8Array.from(t)),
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
      version: 1,
      romSha256: this.cartridge.sha256,
      inputs: this.inputs.slice(),
      memory: encode(this.nes.createBinarySaveState()),
    };
  }
  async restore(s: SaveState) {
    if (s.version !== 1 || s.romSha256 !== this.cartridge.sha256)
      throw Error("state ROM/version mismatch");
    // Rebuild non-serialized APU filter and mapper latches at the exact frame boundary.
    await this.reset();
    for (const input of s.inputs) this.step(input);
    if (this.save().memory !== s.memory) throw Error("state diverged");
  }
  hash() {
    const state = this.nes.createBinarySaveState(),
      b = new Uint8Array(state.length + this.rgba.length);
    b.set(state);
    b.set(this.rgba, state.length);
    return digest(b);
  }
}
