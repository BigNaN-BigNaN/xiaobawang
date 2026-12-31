import { act3 } from "./assets/act3";
import { diver } from "./assets/diver";
import { patrol } from "./assets/patrol";
import { relic } from "./assets/relics";
import { canyon } from "./assets/stages/act2";
import { mkdirSync, existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { workshop } from "./assets/geometry";
import { hero } from "./assets/hero";
import { enemy } from "./assets/enemies";
import { mantis } from "./assets/bosses";
import { stage } from "./assets/stages/act1";
import { effect } from "./assets/effects";
import { save } from "./assets/exporter";
import { manifest, registerAsset } from "./assets/manifest";
import { hazard, dimensions } from "./assets/stages/hazards";
const jobs = new Map<string, typeof hero>();
for (const [fn, names] of [
  [
    act3,
    "boss_beetle beetle_bolt water_leaper forest_gunner spore_turret leaper forest_backdrop forest_floor forest_vine base_backdrop base_deck boss_arena_act3",
  ],
  [hero, "ryu"],
  [enemy, "guard crawler flyer gunner"],
  [mantis, "boss_mantis"],
  [
    effect,
    "container pickup_orb ninpo_shuriken ninpo_windmill ninpo_fire_dragon ninpo_fire_wheel ninpo_vacuum",
  ],
  [
    stage,
    "chamber specimen floor_deck steel_girder wall_block overhead_pipe copper_pipe valve bracket lab_backdrop crt fg_truss door_airlock boss_arena_act1",
  ],
  [diver, "boss_night_diver"],
  [
    canyon,
    "canyon_floor canyon_wall dam_bridge waterfall_column canyon_backdrop boss_arena_act2 moving_platform falling_rock",
  ],
  [patrol, "canyon_ninja turret jet_trooper"],
  [relic, "pickup_heal pickup_ninpo pickup_1up pickup_sword pickup_invincible"],
  [hazard, Object.keys(dimensions).join(" ")],
] as const)
  for (const id of names.split(" ")) registerAsset(jobs, id, fn);
const dir = "public/assets/models";
mkdirSync(dir, { recursive: true });
if (realpathSync(dir) !== resolve(realpathSync("."), dir))
  throw Error("Redirected asset directory: " + dir);
const filters = process.argv
  .slice(2)
  .filter((a) => a !== "--" && a !== "--only")
  .flatMap((a) => a.replace(/^--only=/, "").split(/[,\s]+/));
for (const id of filters) if (!jobs.has(id)) throw Error("Unknown asset " + id);
for (const [id, make] of jobs) {
  if (
    filters.length &&
    !filters.includes(id) &&
    existsSync(dir + "/" + id + ".glb")
  )
    continue;
  const kit = workshop(id);
  make(kit);
  if (kit.name !== id) throw Error("Asset name mismatch: " + id);
  await save(kit, dir);
}
await manifest(dir, [...jobs.keys()]);
