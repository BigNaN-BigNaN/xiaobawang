import { forestBlank } from "../emulator/ng3/act3";
import type { EmulatorDebugSnapshot, RemasterFrameState } from "../shared";
import { renderedFrame } from "../emulator/rendered";

type RasterDebug = EmulatorDebugSnapshot & { [renderedFrame]?: Uint8Array };

function hasColor(pixels: Uint8Array, start: number) {
  for (let i = start; i < pixels.length; i += 4)
    if (pixels[i] | pixels[i + 1] | pixels[i + 2]) return true;
  return false;
}

export function blackPalette(debug: RasterDebug) {
  // PPUMASK can blank a colored palette. VBlank can also change RAM early.
  const pixels = debug[renderedFrame];
  if (pixels) return !hasColor(pixels, 0);
  // Sprite color zero is transparent, including its palette mirrors.
  const { palette, rgb } = debug;
  for (let i = 0; i < 32; i++) {
    if (i >= 16 && i % 4 === 0) continue;
    if (rgb[palette[i] & 63] !== 0) return false;
  }
  return true;
}

export function playfieldBlack(state: RemasterFrameState) {
  if (state.act === 3 && state.presentationMode === "stage3d") return forestBlank(state.debug);
  if ((state.act !== 1 && state.act !== 2) || state.presentationMode !== "stage3d") return false;
  const pixels = (state.debug as RasterDebug)[renderedFrame];
  if (!pixels) return false;
  const start = 42 * 256 * 4;
  // During the shaft exit the room ID can be on either side of the handoff.
  // Accept only a single sprite-sized patch at the exit with no platforms.
  if (state.surfaces?.length !== 0 ||
      (state.stageId !== "1-1B" && state.stageId !== "1-1C"))
    return !hasColor(pixels, start);
  let top = -1;
  for (let i = start; i < pixels.length; i += 4) {
    if (!(pixels[i] | pixels[i + 1] | pixels[i + 2])) continue;
    const y = i >> 10;
    if (top < 0) top = y;
    if (((i >> 2) & 255) < 216 || y - top >= 40) return false;
  }
  return true;
}
