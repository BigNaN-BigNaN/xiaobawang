import * as T from "three";

const counts = {
  missingRequiredModels: 0,
  placeholderReplacements: 0,
  bindingFailures: 0,
  unrecognizedRequiredEntities: 0,
};
type Issue = {
  category: keyof typeof counts;
  id: string;
  path?: string;
  detail: string;
  cause?: unknown;
};
export const integrity = { ...counts, errors: [] as Issue[] };
export function report(issue: Issue) {
  integrity[issue.category]++;
  integrity.errors.push(issue);
  console.error("[integrity]", issue);
}

const paired = (...names: string[]) => names.flatMap((n) => [n + "L", n + "R"]);
const person = [
  "torso",
  "pelvis",
  "head",
  ...paired("arm", "forearm", "leg", "shin"),
];
const soldier = [...person, "swordPivot", "contactShadow"];
export const forestModels = [
  "boss_beetle",
  "beetle_bolt",
  "water_leaper",
  "forest_gunner",
  "spore_turret",
  "leaper",
  "forest_backdrop",
  "forest_floor",
  "forest_vine",
  "base_backdrop",
  "base_deck",
  "boss_arena_act3",
];
const nodes: Record<string, string[]> = {
  boss_beetle: [
    "root",
    "carapaceL",
    "carapaceR",
    "core",
    "mandibleL",
    "mandibleR",
    "muzzle",
    "legL",
    "legR",
  ],
  beetle_bolt: ["root", "core", "tail"],
  water_leaper: ["root", "body", "fin", "jaw"],
  forest_gunner: [
    "root",
    "pelvis",
    "torso",
    "head",
    "armL",
    "armR",
    "forearmL",
    "forearmR",
    "legL",
    "legR",
    "shinL",
    "shinR",
    "cannon",
    "muzzle",
  ],
  spore_turret: ["root", "bulb", "muzzle"],
  leaper: ["root", "torso", "legs"],
  forest_vine: ["root", "grip"],
  base_deck: ["root", "cap", "belt"],
  boss_arena_act3: ["root", "floor", "leftDeck", "rightDeck"],
  ryu: [
    ...soldier,
    "swordBladeNormal",
    "swordBladePower",
    ...[1, 2, 3, 4, 5].map((i) => "scarfSeg" + i),
  ],
  guard: soldier,
  gunner: soldier,
  canyon_ninja: person,
  jet_trooper: paired("leg", "shin", "arm"),
  flyer: paired("wing"),
  crawler: ["-1_-1", "-1_1", "1_-1", "1_1"].flatMap((k) => [
    "foot" + k,
    "piston" + k,
  ]),
  boss_mantis: ["weakCore", "chest", ...paired("leg", "arm", "scythe", "wing")],
  boss_night_diver: [
    "body",
    "head",
    "weakCore",
    "thruster",
    "tail",
    "tail1",
    "tail2",
    "tail3",
    "tail4",
    "tail5",
    ...paired("arm", "elbow", "claw", "leg", "shin", "foot"),
  ],
  container: ["runes"],
  chamber: ["specimenBody"],
  turret: ["yaw", "barrel", "muzzle"],
  sand_trap: paired("jaw"),
  spike_ball: ["wheel"],
  lava_geyser: ["swirl"],
};
const materials: Record<string, string[]> = {
  boss_beetle: ["blackShell", "brushedGold", "furnaceRed"],
  beetle_bolt: ["hotRed", "whiteTip"],
  water_leaper: ["darkShell", "greenRim"],
  forest_gunner: ["darkShell", "amberAccent"],
  spore_turret: ["darkShell", "furnaceRed"],
  leaper: ["darkShell", "amberAccent"],
  forest_vine: ["bark", "greenRim"],
  base_deck: ["steel", "amberAccent"],
  boss_arena_act3: ["blackSteel", "goldEdge", "wetFloor"],
  ryu: ["blueSteelBlade", "ionEdge", "giltRune"],
  boss_mantis: ["weakPulse", "plasmaCut"],
  overhead_pipe: ["chrome"],
  chamber: ["quartz", "serum"],
  pickup_ninpo: ["spirit"],
  waterfall_column: ["cascade"],
  canyon_backdrop: ["cascade"],
  boss_arena_act2: ["cascade"],
};

// Only repair missing animation anchors after recording the failure. This
// keeps the diagnostics available even if a required joint is dereferenced.
export function checkBindings(id: string, path: string, group: T.Group) {
  const fail = (detail: string) =>
    report({ category: "bindingFailures", id, path, detail });
  for (const name of nodes[id] ?? []) {
    if (group.getObjectByName(name)) continue;
    if (!group.userData.placeholder) fail("Missing node " + name);
    const anchor = new T.Group();
    anchor.name = name;
    group.add(anchor);
  }
  if (group.userData.placeholder) return;
  const found = new Set<string>();
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const mat = o.material;
    if (!(mat instanceof T.MeshStandardMaterial)) return;
    found.add(mat.name);
    if (mat.name === "cascade" && !mat.map) fail("Missing cascade.map");
  });
  if (!found.size) fail("No PBR mesh");
  for (const name of materials[id] ?? [])
    if (!found.has(name)) fail("Missing material " + name);
}
