import * as T from "three";
import type { RemasterFrameState as State } from "../shared";

// Every transform is sampled from the same emulated frame, including after restore.
export function mantis(
  world: T.Object3D,
  model: T.Object3D,
  cameraDistance: number,
) {
  const joint = (name: string) => model.getObjectByName(name);
  const limbs = ["L", "R"].map((side) => {
    const leg = joint("leg" + side);
    return {
      leg,
      x: leg?.position.x ?? 0,
      arm: joint("arm" + side),
      blade: joint("scythe" + side),
      wing: joint("wing" + side),
    };
  });
  const core = joint("weakCore"),
    chest = joint("chest");
  const metals = new Map<T.MeshStandardMaterial, T.Color>();
  model.traverse((o) => {
    if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)
      metals.set(o.material, o.material.emissive.clone());
  });
  const batch = (geometry: T.BufferGeometry, count: number, add = false) => {
    const m = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({
        transparent: add,
        depthWrite: !add,
        blending: add ? T.AdditiveBlending : T.NormalBlending,
      }),
      count,
    );
    m.frustumCulled = false;
    m.count = 0;
    world.add(m);
    return m;
  };
  const flame = batch(new T.IcosahedronGeometry(1, 1), 512),
    wave = batch(new T.RingGeometry(0.96, 1, 48), 64, true),
    embers = batch(new T.OctahedronGeometry(1), 2048, true);
  // Shade the existing instanced shells from the hot front to the smoky limb.
  const vertices = flame.geometry.getAttribute("position");
  const shade = new T.BufferAttribute(new Float32Array(vertices.count * 3), 3);
  for (let i = 0; i < vertices.count; i++) {
    const front = Math.max(0, vertices.getZ(i));
    const x = vertices.getX(i), y = vertices.getY(i);
    const warp = 1 + 0.19 * Math.sin(7 * x + 4 * y + 3 * front);
    vertices.setXYZ(i, x * warp, y * warp, vertices.getZ(i));
    shade.setXYZ(i, 0.16 + 0.84 * front, front * front, front * front);
  }
  flame.geometry.setAttribute("color", shade);
  flame.material.vertexColors = true;
  const batches = [flame, wave, embers],
    point = new T.Object3D(),
    color = new T.Color();
  function emit(
    m: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    w: number,
    h = w,
    a = 0,
  ) {
    if (m.count >= m.instanceMatrix.count) return;
    // Undo perspective magnification at the effect depth for NES pixel anchors.
    const k = 1 - z / cameraDistance;
    point.position.set(128 + (x - 128) * k, y * k, z);
    point.rotation.z = a;
    point.scale.set(w, h, h);
    point.updateMatrix();
    m.setMatrixAt(m.count, point.matrix);
    m.setColorAt(m.count++, color.setRGB(r, g, b));
  }
  const hot = new T.PointLight(0xff6318, 0, 105);
  world.add(hot);
  function burst(x: number, y: number, f: number, size: number) {
    const p = (f % 21) / 21,
      r = size * (0.45 + 0.55 * Math.sin(Math.PI * p));
    emit(
      wave,
      x,
      y,
      27,
      2 * (1 - p),
      0.5 * (1 - p),
      0.08,
      size * (0.75 + 2 * p),
      size * (0.55 + p),
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + f * 0.08;
      const dx = r * Math.cos(a), dy = r * Math.sin(a);
      const flicker = Math.cos(i + f * 0.44);
      const width = r * (0.39 + 0.13 * flicker);
      // Dark drifting fragments sit behind the hotter orange tongues.
      emit(
        flame, x + dx * 0.91, y + dy * 0.91 + p * r * 0.52,
        16, 0.23, 0.014, 0.008, width * 1.45, width * 1.18, a,
      );
      emit(
        flame, x + dx * 0.63, y + dy * 0.63,
        22, 3.6, 0.56 + 0.22 * flicker, 0.026, width * (1.65 + 0.24 * flicker), width * 0.76, a,
      );
    }
    emit(flame, x, y, 28, 6.4, 0.084, 0.022, r * 0.62, r * 0.36, f * 0.21);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + Math.floor(f / 21),
        t = ((f + i * 9) % 23) / 23,
        d = size * (0.85 + t * 3.2);
      emit(
        embers,
        x + d * Math.cos(a),
        y + d * Math.sin(a) + 25 * t - 8 * t * t,
        28,
        5,
        1.5 - t,
        0.15,
        4 * (1 - t) + 0.6,
        0.54,
        a,
      );
    }
  }
  return (
    state: State | undefined,
    portrait: boolean,
    show: boolean,
    yaw: number,
  ) => {
    const boss = state?.boss,
      f = state?.frame ?? 0,
      dying = boss?.hp === 0,
      // Slot 23 retires before the phase register leaves 0x80.
      body =
        dying &&
        boss.phase === 0x80 &&
        state!.entities.some((e) => e.kind === "boss_mantis");
    model.visible = show && !!boss && (!dying || body);
    hot.intensity = 0;
    for (const m of batches) m.count = 0;
    if (model.visible && boss) {
      const scale = portrait ? 1 : 0.94,
        shake = body ? Math.sin(f * 2.6) : 0;
      model.position.set(
        boss.x + shake * 1.5,
        120 - boss.y + 38.066914 * scale - 18,
        0,
      );
      model.rotation.y = portrait ? -yaw : 0;
      model.scale.set(scale * boss.facing, scale, scale);
      const pulse = Math.sin(f * 0.18);
      core?.scale.setScalar(1 + 0.14 * pulse);
      if (chest) chest.rotation.z = 0.045 * pulse + shake * 0.13;
      limbs.forEach(({ leg, x, arm, blade, wing }, i) => {
        const side = i ? 1 : -1,
          beat = Math.sin(f * 0.13 + side * 0.75);
        if (leg) leg.position.x = x + side * (6.5 + beat * 1.4);
        if (arm)
          arm.rotation.z = 0.99 + side * 0.56 + beat * 0.13 + shake * 0.17;
        if (blade) blade.rotation.z = -0.27 + side * 0.1 - beat * 0.16;
        if (wing)
          wing.rotation.z =
            side * 0.08 + 0.21 * Math.sin(f * 0.48 + side) + shake * 0.19;
      });
      for (const [mat, base] of metals) {
        mat.emissive.copy(base);
        if (dying)
          mat.emissive.add(color.setRGB(0.14 + 0.11 * shake, 0.016, 0.004));
        else if (
          boss.hitFlash &&
          (mat.name === "weakPulse" || mat.name === "plasmaCut")
        )
          mat.emissive.add(color.setRGB(0.24, 0.072, 0.028));
      }
    }
    if (!portrait && state && boss && dying) {
      if (body) {
        const { x, y } = model.position;
        burst(x - 9, y + 7, f, 10);
        burst(x + 12, y - 7, f + 10, 8);
        hot.position.set(x, y, 30);
      }
      for (const e of state.entities) {
        if (e.kind !== "explosion") continue;
        burst(e.x, 120 - e.y, f + e.slot * 7, body ? 8 : 12);
        if (!body) {
          hot.position.set(e.x, 120 - e.y, 32);
          // Rising secondary detonations fan out from the active controller.
          for (const side of [-1, 1]) {
            const t = ((f + side * 9) % 37) / 37;
            burst(
              e.x + side * (5 + 15 * t),
              120 - e.y + 12 + 26 * t,
              f + side * 9,
              9 - 4 * t,
            );
          }
        }
        for (const i of e.oamIndices) {
          const s = state.debug.oam[i];
          if (!s?.visible) continue;
          const t = (f + 7 * i) % 13;
          emit(
            flame,
            s.x + 4,
            120 - s.y - s.height / 2,
            23,
            2.3,
            0.11 + t * 0.041,
            0.04,
            1.6 + t * 0.18,
          );
        }
      }
      if (flame.count) hot.intensity = 1850 + 1150 * Math.cos(f * 1.8);
      for (const m of batches)
        if (m.count) {
          m.instanceMatrix.needsUpdate = true;
          m.instanceColor!.needsUpdate = true;
        }
    }
  };
}
