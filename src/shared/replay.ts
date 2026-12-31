import type { SaveState } from "./index";
export const buttons = [
  "A",
  "B",
  "Select",
  "Start",
  "Up",
  "Down",
  "Left",
  "Right",
] as const;
export type Button = (typeof buttons)[number];
export interface Checkpoint {
  frame: number;
  stage?: string;
  mode?: string;
  bossHp?: number | null;
  sword?: number;
  ninpoType?: string;
  phase?: string;
  action?: string;
  hp?: number;
  score?: number;
  x?: number;
  y?: number;
  worldX?: number;
  kills?: number;
  event?: string;
  hash?: string;
}
export interface Replay {
  version: 1;
  romSha256: string;
  initialState?: SaveState;
  frames: number;
  inputs: { from: number; to: number; buttons: Button[] }[];
  checkpoints?: Checkpoint[];
}
const integer = { type: "integer" },
  frame = { ...integer, minimum: 1, maximum: 10000000 },
  hash = { type: "string", pattern: "^[0-9a-f]{64}$" },
  str = { type: "string" };
function obj(
  properties: Record<string, unknown>,
  required = Object.keys(properties),
) {
  return { type: "object", additionalProperties: false, properties, required };
}
export const replaySchema = obj(
  {
    version: { const: 1 },
    romSha256: hash,
    frames: frame,
    initialState: {
      oneOf: [
        obj(
          {
            version: { const: 1 },
            romSha256: hash,
            memory: str,
            inputs: {
              type: "array",
              items: { ...integer, minimum: 0, maximum: 255 },
            },
          },
          ["version", "romSha256", "inputs"],
        ),
        obj({
          version: { const: 2 },
          romSha256: hash,
          frame: { ...integer, minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
          memory: {
            ...str,
            minLength: 4,
            maxLength: 8388608,
            pattern: "^[A-Za-z0-9+/]+={0,2}$",
          },
        }),
      ],
    },
    inputs: {
      type: "array",
      items: obj({
        from: frame,
        to: frame,
        buttons: { type: "array", uniqueItems: true, items: { enum: buttons } },
      }),
    },
    checkpoints: {
      type: "array",
      items: obj(
        {
          frame,
          stage: str,
          mode: str,
          bossHp: { ...integer, nullable: true },
          sword: integer,
          ninpoType: str,
          phase: str,
          action: str,
          event: str,
          hp: integer,
          score: integer,
          x: integer,
          y: integer,
          worldX: integer,
          kills: integer,
          hash,
        },
        ["frame"],
      ),
    },
  },
  ["version", "romSha256", "frames", "inputs"],
);
