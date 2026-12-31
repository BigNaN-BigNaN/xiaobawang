import * as T from "three";
import type { RemasterFrameState as State } from "../shared";

export function labEffects(world: T.Object3D) {
  const haze = new T.Mesh(
    new T.PlaneGeometry(340, 300),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        time: { value: 0 },
        shaft: { value: new T.Vector3() },
        beacons: { value: 0 },
      },
      vertexShader: `varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
 uniform float time;
 uniform vec3 shaft;
 uniform float beacons;
 void main(){
 // At deck height the G1 beam shifts 37 units toward the left.
 float s=p.x-.42*p.y+(128.-37.-shaft.x);
 float shafts=exp(-pow(abs(s)/shaft.y,2.))+.42*exp(-pow(abs(s+37.)/6.,2.));
 s+=13.;
 float dust=.76+.16*sin(.72*s+.017*time)+.08*cos(1.33*s);
 float vapour=sin(p.x*.072+time*.014)+.55*cos(p.x*.17-time*.03);
 float fog=exp(-pow(abs(p.y+85.+vapour*4.)/16.,2.));
 float halo=exp(-dot(p*vec2(.011,.019)+vec2(0,1.),p*vec2(.011,.019)+vec2(0,1.)));
 float a=shafts*dust*smoothstep(-110.,120.,p.y)*.115+fog*.031+halo*.046;
 vec2 lamp=vec2(abs(p.x-.8)-86.,p.y+33.);
 float red=exp(-length(lamp)*.22)*.65+exp(-length(lamp*vec2(.09,1.25)))*.18;
 gl_FragColor=vec4(vec3(.34,.82,1.)*a+vec3(1.,.012,.004)*red*beacons,1.);
 }`,
    }),
  );
  haze.position.set(128, 0, -9);
  const particles = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    36,
  );
  particles.frustumCulled = false;
  const dummy = new T.Object3D(),
    impact = new T.Vector2();
  const colors = [
    new T.Color(3.2, 2.6, 1.8),
    new T.Color(2.7, 1.06, 0.12),
    new T.Color(1.9, 0.18, 0.022),
  ];
  for (let i = 0; i < 36; i++) particles.setColorAt(i, colors[i % 3]);
  world.add(haze, particles);
  const drag = new T.Vector2(),
    previous = new T.Vector2(),
    older = new T.Vector2();
  let lastFrame = -Infinity;
  let diverFlashing = false;
  let direction = 1;
  let hit = -Infinity,
    hurt = false,
    pickup = false,
    shatter = false;
  function reset() {
    hit = lastFrame = -Infinity;
    diverFlashing = false;
    direction = 1;
    hurt = pickup = shatter = false;
    impact.set(0, 0);
    previous.set(0, 0);
    older.set(0, 0);
    drag.set(0, 0);
    particles.count = 0;
    haze.visible = false;
  }
  reset();
  return {
    reset,
    drag,
    observe(state: State) {
      if (state.act !== 3 && state.act !== 2 && (state.act !== 1 || state.theme !== "lab")) return;
      const h = state.hero;
      if (state.act === 2) {
        const b = state.boss;
        const lit = !!b?.hitFlash && b.hp !== 0;
        if (lit && !diverFlashing) {
          hit = state.frame;
          hurt = pickup = shatter = false;
          direction = h?.facing ?? 1;
          impact.set(b.x, 120 - b.y);
        }
        diverFlashing = lit;
      }
      if (h && lastFrame !== state.frame) {
        if (state.frame !== lastFrame + 1) {
          previous.set(h.x, h.y);
          older.copy(previous);
        }
        drag.set(
          T.MathUtils.clamp(
            (h.y - previous.y) * 0.044 + (h.x - previous.x) * h.facing * 0.024,
            -0.36,
            0.36,
          ),
          T.MathUtils.clamp(
            (h.y - older.y) * 0.028 + (h.x - older.x) * h.facing * 0.016,
            -0.38,
            0.38,
          ),
        );
        older.copy(previous);
        previous.set(h.x, h.y);
        lastFrame = state.frame;
      }
      for (const e of state.events) {
        const damaged = e.type === "hurt";
        if (
          !damaged &&
          e.type !== "boss_hit" &&
          e.type !== "boss_kill" &&
          e.type !== "break" &&
          e.type !== "pickup" &&
          e.type !== "hit" &&
          e.type !== "kill"
        )
          continue;
        const target = damaged
          ? state.hero
          : e.type.startsWith("boss_")
            ? (state.act === 3 ? state.boss?.parts?.find(a => a.hitFlash) ?? state.boss : state.boss)
            : undefined;
        const x = e.x ?? target?.x,
          y = e.y ?? target?.y;
        if (x == null || y == null) continue;
        hit = state.frame;
        hurt = damaged;
        shatter = e.type === "break";
        direction = (h?.facing ?? 1) * (hurt ? -1 : 1);
        pickup = e.type === "pickup" || e.kind?.startsWith("pickup_") === true;
        impact.set(x, 120 - y);
      }
    },
    update(
      f: number,
      shaft: T.Vector3 | undefined,
      beacons: boolean,
      cam: T.PerspectiveCamera,
      flash: T.PointLight,
      canyon = false,
    ) {
      haze.visible = !!shaft;
      particles.count = 0;
      if (!shaft && !canyon) return;
      if (shaft) haze.material.uniforms.shaft.value.copy(shaft);
      haze.material.uniforms.beacons.value = Number(beacons);
      haze.material.uniforms.time.value = f;
      const age = f - hit;
      if (age < 0 || age >= 9) return;

      if (age < 3) {
        // NDC offsets are expressed in physical target pixels. HUD is a separate canvas.
        cam.projectionMatrix.elements[8] += ((age === 1 ? -2 : 1) * 2) / 768;
        cam.projectionMatrix.elements[9] += ((age === 0 ? 1 : -1) * 2) / 720;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        flash.position.set(impact.x, impact.y, 10);
        flash.color.setHex(hurt ? 0xff2639 : pickup ? 0x30ffd4 : 0xffab64);
        flash.intensity = 540 / (1 + age);
      }
      for (let i = 0; i < 36; i++) {
        const layer = i % 3,
          life = 5 + layer * 2;
        if (age >= life) continue;
        // Stable per-hit variation, including on repeated draws of the same frame.
        const seed = (hit * 31 + i * 73 + i * i * 17) % 257;
        const angle = shatter ? seed * 2.4 : 0.64 + ((i * 0.618034 + seed * 0.001) % 1 - 0.5) * 1.85;
        const r = 4.5 + seed * 0.044 + age * (2.6 + (i % 7) * 0.85);
        const offset = ((seed % 23) - 11) * 0.36;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        dummy.position.set(
          impact.x + direction * (r * dx - offset * dy),
          impact.y + r * dy + offset * dx - age * age * 0.18,
          12,
        );
        dummy.rotation.z = direction * angle;
        dummy.scale.set((3.4 - layer * 0.7) * (1 - age / life), 0.16, 0.16);
        dummy.updateMatrix();
        particles.setColorAt(particles.count, colors[layer]);
        particles.setMatrixAt(particles.count++, dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
      particles.instanceColor!.needsUpdate = true;
    },
    dispose() {
      for (const o of [haze, particles]) {
        o.removeFromParent();
        o.geometry.dispose();
        o.material.dispose();
      }
      particles.dispose();
    },
  };
}
