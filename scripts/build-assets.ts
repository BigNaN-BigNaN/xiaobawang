import { mkdirSync, existsSync } from "node:fs";
import { workshop } from "./assets/geometry";
import { hero } from "./assets/hero";
import { enemy } from "./assets/enemies";
import { mantis } from "./assets/bosses";
import { stage } from "./assets/stages/act1";
import { effect } from "./assets/effects";
import { save } from "./assets/exporter";
import { manifest } from "./assets/manifest";
const jobs = new Map<string, typeof hero>();
for (const [fn, names] of [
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
] as const)
  for (const id of names.split(" ")) jobs.set(id, fn);
const dir = "public/assets/models";
mkdirSync(dir, { recursive: true });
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
  await save(kit, dir);
}
await manifest(dir, [...jobs.keys()]);
