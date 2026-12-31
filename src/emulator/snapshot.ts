import type { Raster } from "../shared";

// @nesjs/core 2.7.0. The native loader resets timer phases and recomputes
// mapper banks/IRQ. Restore live components in place, preserving their wiring.
// Only walk local primitive keys, never assign keys provided by a replay.
function components(n: any) {
  return [
    n,
    n.cpu,
    n.ppu,
    n.apu,
    ...n.apu.timers,
    n.mapper,
    n.controller1,
    n.controller2,
  ];
}
function scalars(n: any) {
  return components(n).flatMap((obj) =>
    Object.keys(obj)
      .sort()
      .filter((k) => typeof obj[k] === "number" || typeof obj[k] === "boolean")
      .map((k) => ({ obj, k })),
  );
}
function buffers(n: any) {
  const m = n.mapper;
  return [
    n.cpuram.wram,
    m.prgram,
    m.pput0,
    m.pput1,
    m.pput2,
    m.pput3,
    ...(m.haschrram ? [m.chr] : []),
    n.gamepad1.buttonStates,
    n.gamepad2.buttonStates,
    ...[n.ppu, n.apu].flatMap((o) =>
      Object.keys(o)
        .sort()
        .map((k) => o[k])
        .filter((v) => v instanceof Uint8Array),
    ),
  ];
}
function encode(b: Uint8Array) {
  if ("toBase64" in b) return (b as any).toBase64() as string;
  let s = "";
  for (let i = 0; i < b.length; i += 8192)
    s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
}
function decode(s: string): Uint8Array {
  if (s.length > 8388608) throw Error("state too large");
  if ("fromBase64" in Uint8Array) return (Uint8Array as any).fromBase64(s);
  const raw = atob(s),
    b = new Uint8Array(raw.length);
  for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i);
  return b;
}
function wide(n: any) {
  const m = n.mapper;
  return [
    m.prg_map,
    m.chr_map,
    m.chrreg ?? [],
    n.apu.timers[0].values,
    n.apu.timers[1].values,
  ];
}
export function pack(
  n: any,
  frame: number,
  rgba: Uint8Array,
  audio: Float32Array,
  lines: Raster[],
  displayOam?: Uint8Array,
) {
  const m = n.mapper,
    noise = n.apu.timers[3].values;
  const blocks: Uint8Array[] = [
    rgba,
    new Uint8Array(audio.buffer, audio.byteOffset, audio.byteLength),
    new Uint8Array(Uint16Array.from(noise).buffer),
    ...buffers(n).map((b) => Uint8Array.from(b)),
  ];
  const refs = new Map<Uint8Array, number>();
  function ref(b: Uint8Array) {
    let i = refs.get(b);
    if (i === undefined) {
      i = blocks.push(b) - 1;
      refs.set(b, i);
    }
    return i;
  }
  const header = new TextEncoder().encode(
    JSON.stringify({
      frame,
      crc: m.crc,
      regs: scalars(n).map(({ obj, k }) => obj[k]),
      wide: wide(n),
      mirror: [m.nt0, m.nt1, m.nt2, m.nt3].map((t) =>
        [m.pput0, m.pput1, m.pput2, m.pput3].indexOf(t),
      ),
      lines: lines.map((l) => [
        l.x,
        l.scrollY,
        l.bg,
        l.sprite,
        l.height,
        l.banks,
        ref(l.palette),
        ...l.nametables.map(ref),
      ]),
      displayOam: displayOam && ref(displayOam),
      sizes: blocks.map((b) => b.length),
    }),
  );
  const out = new Uint8Array(
    4 + header.length + blocks.reduce((s, b) => s + b.length, 0),
  );
  new DataView(out.buffer).setUint32(0, header.length, true);
  out.set(header, 4);
  let pos = 4 + header.length;
  for (const b of blocks) {
    out.set(b, pos);
    pos += b.length;
  }
  return encode(out);
}
function check(ok: boolean) {
  if (!ok) throw Error("invalid binary snapshot");
}
export function unpack(n: any, frame: number, memory: string) {
  const b = decode(memory);
  let pos =
    4 + new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(b.subarray(4, pos))),
    m = n.mapper;
  check(
    h.frame === frame &&
      Number.isSafeInteger(frame) &&
      frame >= 0 &&
      h.crc === m.crc,
  );
  const blocks: Uint8Array[] = h.sizes.map((size: number) => {
    check(Number.isSafeInteger(size) && size >= 0 && size <= b.length - pos);
    const start = pos;
    pos += size;
    return b.slice(start, pos);
  });
  const [rgba, audio, noise] = blocks;
  const displayOam =
    h.displayOam === undefined ? undefined : blocks[h.displayOam];
  check(
    h.displayOam === undefined ||
      (Number.isSafeInteger(h.displayOam) && displayOam?.length === 256),
  );
  check(
    pos === b.length &&
      rgba.length === 245760 &&
      audio.length % 4 === 0 &&
      [186, 65534].includes(noise.length),
  );
  const regs = scalars(n),
    arrays = buffers(n),
    maps = wide(n);
  check(
    h.regs.length === regs.length &&
      regs.every(({ obj, k }, i) =>
        typeof obj[k] === "boolean"
          ? typeof h.regs[i] === "boolean"
          : Number.isFinite(h.regs[i]),
      ),
  );
  check(arrays.every((a, i) => a.length === blocks[3 + i]?.length));
  check(
    maps.every(
      (a, i) =>
        Array.isArray(h.wide[i]) &&
        a.length === h.wide[i].length &&
        h.wide[i].every(Number.isInteger),
    ),
  );
  check(
    h.mirror.length === 4 &&
      h.mirror.every((i: number) => Number.isInteger(i) && i >= 0 && i < 4),
  );
  check(h.lines.length === (frame ? 240 : 0));
  const lines: Raster[] = [];
  for (const [x, scrollY, bg, sprite, height, bank, pal, ...nt] of h.lines) {
    const prev = lines.at(-1);
    check(
      Array.isArray(bank) &&
        bank.length === 8 &&
        bank.every(Number.isInteger) &&
        blocks[pal]?.length === 32 &&
        nt.length === 4 &&
        nt.every((i: number) => blocks[i]?.length === 1024),
    );
    const pages = nt.map((i: number) => blocks[i]);
    lines.push({
      y: lines.length,
      x,
      scrollY,
      bg,
      sprite,
      height,
      banks:
        prev && prev.banks.every((v, i) => v === bank[i]) ? prev.banks : bank,
      palette: blocks[pal],
      nametables:
        prev && prev.nametables.every((p, i) => p === pages[i])
          ? prev.nametables
          : pages,
    });
  }
  regs.forEach(({ obj, k }, i) => (obj[k] = h.regs[i]));
  arrays.forEach((a, i) => {
    const data = blocks[i + 3];
    if (a instanceof Uint8Array) a.set(data);
    else for (let j = 0; j < a.length; j++) a[j] = data[j];
  });
  maps.forEach((a, i) => {
    for (let j = 0; j < a.length; j++) a[j] = h.wide[i][j];
  });
  n.apu.timers[3].values = new Uint16Array(noise.buffer);
  for (let i = 0; i < 4; i++) m["nt" + i] = m["pput" + h.mirror[i]];
  return { rgba, audio: new Float32Array(audio.buffer), lines, displayOam };
}
export { encode };
