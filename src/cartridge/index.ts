import { unzipSync } from "fflate";
import type { LoadCartridge } from "../shared";
export async function digest(b: Uint8Array) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(b))),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
export const loadCartridge: LoadCartridge = async (input) => {
  let bytes =
    input instanceof Uint8Array
      ? new Uint8Array(input)
      : new Uint8Array(await input.arrayBuffer());
  if (bytes.length > 16777216) throw Error("file too large");
  if (bytes[0] === 80 && bytes[1] === 75) {
    let selected = false;
    const files = unzipSync(bytes, {
      filter: (f) => {
        if (
          selected ||
          !f.name.match(/\.nes$/i) ||
          f.name.startsWith("__MACOSX/")
        )
          return false;
        if (f.originalSize > 8388608) throw Error("ROM too large");
        return (selected = true);
      },
    });
    bytes = new Uint8Array(Object.values(files)[0] || []);
  }
  if (
    bytes.length < 16 ||
    new DataView(bytes.buffer).getUint32(0) !== 0x4e45531a
  )
    throw Error("missing iNES header");
  const mapper = (bytes[6] >> 4) | (bytes[7] & 240),
    prgSize = bytes[4] * 16384,
    chrSize = bytes[5] * 8192;
  if (
    !prgSize ||
    bytes.length < 16 + prgSize + chrSize + (bytes[6] & 4 ? 512 : 0)
  )
    throw Error("truncated ROM");
  return { bytes, mapper, prgSize, chrSize, sha256: await digest(bytes) };
};
