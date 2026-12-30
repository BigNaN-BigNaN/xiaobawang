import Ajv from "ajv";
import { buttons, replaySchema, type Replay } from "../shared/replay";
const validate = new Ajv().compile<Replay>(replaySchema);
export function parseReplay(value: unknown, sha: string) {
  if (!validate(value)) throw Error(JSON.stringify(validate.errors));
  if (
    value.romSha256 !== sha ||
    (value.initialState && value.initialState.romSha256 !== sha)
  )
    throw Error("ROM mismatch");
  const masks = new Uint8Array(value.frames);
  for (const { from, to, buttons: keys } of value.inputs) {
    if (from > to || to > value.frames) throw Error("range outside replay");
    const mask = keys.reduce((v, k) => v | (1 << buttons.indexOf(k)), 0);
    for (let i = from - 1; i < to; i++) masks[i] |= mask;
  }
  if (value.checkpoints?.some((c) => c.frame > value.frames))
    throw Error("unreachable checkpoint");
  return { replay: value, masks };
}
export function record(
  romSha256: string,
  masks: Uint8Array,
  initialState?: Replay["initialState"],
): Replay {
  const inputs: Replay["inputs"] = [];
  for (let i = 0; i < masks.length;) {
    const start = i,
      mask = masks[i++];
    while (i < masks.length && masks[i] === mask) i++;
    if (mask)
      inputs.push({
        from: start + 1,
        to: i,
        buttons: buttons.filter((_, j) => mask & (1 << j)),
      });
  }
  return { version: 1, romSha256, frames: masks.length, initialState, inputs };
}
