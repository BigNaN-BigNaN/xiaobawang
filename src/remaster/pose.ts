import type * as T from "three";
import type { Actor, RemasterFrameState as State } from "../shared";
export function blades(model: T.Object3D, power: boolean) {
  for (const name of ["swordBladeNormal", "swordBladePower"]) {
    const blade = model.getObjectByName(name);
    if (blade) {
      blade.scale.setScalar(1);
      blade.visible = name === "swordBladePower" ? power : !power;
    }
  }
}
export function pose(
  model: T.Object3D,
  a: Actor,
  state: State,
  tiles: State["playfield"],
  drag?: T.Vector2,
) {
  const get = (id: string) => model.getObjectByName(id)!;
  const f = state.frame,
    wave = Math.sin(f * 0.36);
  model.position.set(a.x, 120 - a.y, 0);
  model.scale.set(a.facing, 1, 1);
  if (model.userData.placeholder) return;
  if (
    a.kind !== "hero" &&
    a !== state.hero &&
    !["guard", "crawler", "container", "gunner", "forest_gunner"].includes(a.kind)
  ) {
    model.rotation.z = a.kind.startsWith("ninpo") ? f * 0.28 : wave * 0.12;
    for (const side of ["L", "R"]) {
      const wing = get("wing" + side);
      if (wing) wing.rotation.x = wave * 0.8;
    }
    return;
  }
  if (a.kind === "container") {
    model.rotation.y = f * 0.035;
    if (!get("runes")) return;
    get("runes").rotation.z = f * 0.06;
    get("runes").scale.setScalar(1 + 0.08 * wave);
    return;
  }
  if (a.kind === "crawler") {
    // RAM anchor sits ten pixels above the deck. Lift the returning pair only.
    model.position.y -= 4;
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const key = s + "_" + t;
        get("foot" + key).rotation.z = Math.max(0, wave * s) * t * 0.27;
        get("piston" + key).rotation.z = -Math.max(0, wave * s) * t * 0.46;
      }
    return;
  }
  const hero = a === state.hero,
    act = hero ? state.hero!.action : "run",
    slash = act === "slash",
    low =
      act === "crouch" || (slash && (a.typeId === 0x14 || a.typeId === 0x15)),
    hangSlash = hero && a.typeId === 0x0f,
    airSlash = hero && (a.typeId === 0x12 || a.typeId === 0x13),
    hanging = act === "hang" || hangSlash,
    high = hanging || act === "climb",
    air = act === "jump" || act === "fall" || airSlash;
  if (get("contactShadow")) get("contactShadow").visible = !high && !air;
  const stride = act === "run" ? wave * (hero ? 0.9 : 0.56) : 0.33;
  const body = get("torso"),
    hip = get("pelvis");
  body.rotation.z =
    act === "hurt"
      ? 0.52
      : high
        ? 0.06
        : low
          ? -0.31
          : slash
            ? -0.56
            : act === "run"
              ? -0.39
              : -0.14;
  body.rotation.y = slash && !hangSlash ? -0.45 : 0.24;
  hip.rotation.z = act === "jump" ? (-Math.PI * 2 * (f % 24)) / 24 : 0;
  hip.position.y = low ? -10 : high ? -3 : air ? 0 : -1;
  get("head").rotation.z = -body.rotation.z * 0.75;
  if (hero) {
    blades(model, state.hero!.swordLevel === 2);
    const sim = (model.userData.sim ??= {
      last: -1,
      angle: new Float32Array(5),
      v: new Float32Array(5),
      air: false,
      land: -100,
      cast: -100,
    });
    if (state.boss?.hp === 0) {
      sim.last = f;
      sim.air = air;
      sim.land = sim.cast = -100;
      for (let i = 0; i < 5; i++) {
        const joint = get("scarfSeg" + (i + 1));
        sim.v[i] = 0;
        sim.angle[i] =
          0.16 * Math.sin(f * 0.31 - i * 0.85) + (i ? 0 : -body.rotation.z);
        if (joint) joint.rotation.z = sim.angle[i];
      }
    } else if (sim.last !== f) {
      if (f < sim.last || f - sim.last > 10) {
        sim.air = air;
        sim.angle.fill(0);
        sim.v.fill(0);
        sim.land = sim.cast = -100;
      }
      if (sim.air && !air) sim.land = f;
      if (state.events.some((e) => e.type === "ninpo")) sim.cast = f;
      sim.air = air;
      sim.last = f;
      for (let i = 0; i < 5; i++) {
        const joint = get("scarfSeg" + (i + 1)) ?? get("scarfTail" + (i + 1));
        if (!joint) continue;
        const target =
          (i ? sim.angle[i - 1] * 0.28 : -body.rotation.z) +
          (act === "run" ? 0.19 : 0.1) * Math.sin(f * 0.24 - i * 0.8);
        if (drag) {
          const lag = i < 2 ? 1 : 2;
          joint.rotation.z = sim.angle[i] =
            (i ? 0 : -body.rotation.z) +
            (lag === 1 ? drag.x : drag.y) * 0.23 +
            0.073 * Math.sin((f - lag) * 0.29 - i * 0.68) +
            0.08 * Math.sin((f - lag) * 0.13 - i * 0.28);
          continue;
        }
        sim.v[i] = 0.76 * sim.v[i] + 0.17 * (target - sim.angle[i]);
        joint.rotation.z = sim.angle[i] += sim.v[i];
      }
    }
    body.rotation.z += 0.028 * Math.sin(f * 0.09);
  }
  if (air && !airSlash) {
    body.rotation.z = -0.87;
    hip.rotation.z = act === "jump" ? (-Math.PI * 2 * ((f + 9) % 24)) / 24 : 0;
  }
  if (hanging) {
    const pipe = tiles.find(
      (t) =>
        t.semantic === "pipe" &&
        t.palette === 1 &&
        [0xc1, 0xc3, 0xc4, 0xc6].includes(t.tile & 255) &&
        a.x >= t.x &&
        a.x < t.x + 8 &&
        Math.abs(t.y - a.y) < 32,
    );
    // Keep the crown below the pipe radius while the raised glove overlaps its underside.
    hip.position.y = pipe ? a.y - (pipe.y + 2) - 20.3 : -1;
  }
  for (const side of ["L", "R"]) {
    const s = side === "R" ? 1 : -1;
    const arm = get("arm" + side),
      elbow = get("forearm" + side),
      leg = get("leg" + side),
      shin = get("shin" + side);
    leg.rotation.z = low
      ? 1.35 + s * 0.42
      : high
        ? 0.85 + s * wave * 0.55
        : air
          ? 1.15 + s * 0.8
          : stride * s + 0.21;
    shin.rotation.z = low
      ? -2.55
      : high || air
        ? -1.6
        : -0.42 - Math.max(0, -stride * s) * 0.68;
    arm.rotation.z = high
      ? 2.44 + s * wave * 0.24
      : slash
        ? s === 1
          ? 1.96
          : -0.94
        : -0.48 - s * stride;
    elbow.rotation.z = slash ? 0.6 : 1.28;
    if (low) {
      leg.rotation.z = s === 1 ? 1.8 : 0.74;
      shin.rotation.z = s === 1 ? -1.93 : -2.46;
      arm.rotation.z = s === 1 ? 0.94 : -0.44;
      elbow.rotation.z = s === 1 ? 1.36 : 1.78;
    }
    if (air) {
      leg.rotation.z = 1.88 + s * 0.36;
      shin.rotation.z = -2.46;
      if (!airSlash) {
        arm.rotation.z = 1.05 + s * 0.43;
        elbow.rotation.z = 1.6;
      }
    }
    if (high) {
      arm.rotation.z = hanging ? 2.91 + s * 0.42 : 1.32 + s * wave * 0.51;
      elbow.rotation.z = hanging ? 0.38 : 0.7;
      leg.rotation.z = hanging ? 0.48 + s * 0.27 : 1.34 + s * wave * 0.4;
      shin.rotation.z = hanging ? -1.15 : -1.32;
      if (!hanging) hip.position.y = -1;
      if (hangSlash && s === 1) {
        arm.rotation.z = 0.83;
        elbow.rotation.z = 0.65;
      }
    }
    if (hero && f - model.userData.sim.cast < 10) {
      arm.rotation.z = 1.2;
      elbow.rotation.z = 1.65;
    }
    if (s === 1) {
      const sf = Math.max(0, Math.min(3, state.hero?.slashFrame ?? 0));
      const sword = get("swordPivot");
      if (!sword) continue;
      sword.rotation.z =
        (slash
          ? [0.57, 0.22, 0.06, -0.08][sf]
          : hero
            ? act === "run"
              ? -3.12
              : -2.76
            : 0.84) -
        body.rotation.z -
        arm.rotation.z -
        elbow.rotation.z;
      sword.visible =
        slash || (!low && ((!high && !air) || hangSlash || airSlash));
    }
  }
  // Align grounded feet after flexion. Airborne positions stay anchored to RAM.
  if (!air && !high && (hero || state.act !== 2)) {
    let sole = Infinity;
    for (const side of ["L", "R"]) {
      const l = get("leg" + side).rotation.z,
        k = l + get("shin" + side).rotation.z;
      sole = Math.min(
        sole,
        -8 * Math.cos(l) -
          9.65 * Math.cos(k) +
          Math.sin(k) -
          2.7 * Math.abs(Math.sin(k)),
      );
    }
    hip.position.y = -(hero ? 20 : 18) - sole;
    if (hero)
      hip.position.y -=
        1.8 * Math.max(0, 1 - (f - model.userData.sim.land) / 6);
  }
}
