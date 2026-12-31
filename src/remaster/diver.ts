import * as T from "three";
import { reflectSource } from "./wetDeck";
import type { RemasterFrameState as State } from "../shared";

// Local +X is the flight direction. Keep the dark centre on the OAM anchor.
export function plasmaBolt() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(22, 11).translate(-5, 0, 0),
    new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      vertexShader: `
        varying vec2 q;
        void main(){
          q=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 q;
        void main(){
          float x=q.x, y=abs(q.y);
          float blade=y+.58*abs(x);
          float edge=1.-smoothstep(.36,1.12,abs(blade-2.62));
          float tail=smoothstep(-16.,-2.,x)*(1.-smoothstep(-3.,-.4,x));
          float stream=tail*(1.-smoothstep(.12,1.42,y));
          vec3 c=vec3(.22,.001,.004)+vec3(5.1,.014,.055)*(edge+.65*stream);
          gl_FragColor=vec4(c,max(stream,1.-smoothstep(3.,4.,blade)));
        }`,
    }),
  );
  mesh.renderOrder = 100;
  reflectSource(mesh);
  return mesh;
}

// Pool geometry, never integrate particle positions across emulated frames.
export function combat(world: T.Group, asset: T.Group, aura: T.SpriteMaterial, bolt: ReturnType<typeof plasmaBolt>) {
  const body = asset.clone(),
    joint = (id: string) => body.getObjectByName(id)!;
  reflectSource(body);
  const volley = new T.Group();
  volley.renderOrder = 100;
  for (let i = 0; i < 5; i++) volley.add(bolt.clone());
  world.add(body, volley);
  const metals = new Map<T.MeshStandardMaterial, T.Color>();
  body.traverse((m) => {
    if (m instanceof T.Mesh && m.material instanceof T.MeshStandardMaterial)
      metals.set(m.material, m.material.emissive.clone());
  });
  const tint = new T.Color();
  function flare(parent: T.Object3D, color: number, size: number) {
    const mat = aura.clone();
    mat.color.setHex(color).multiplyScalar(3);
    const sprite = new T.Sprite(mat);
    sprite.scale.setScalar(size);
    parent.add(sprite);
    return sprite;
  }
  const core = flare(joint("weakCore"), 0xff1848, 24),
    jet = flare(joint("thruster"), 0x1faaff, 32);
  core.material.depthTest = false;
  core.renderOrder = 12;
  core.material.opacity = .67;
  const particles = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    768,
  );
  particles.frustumCulled = false;
  particles.renderOrder = 3;
  particles.boundingSphere = new T.Sphere(new T.Vector3(128, 0, 0), 220);
  world.add(particles);
  const obj = new T.Object3D();
  function dot(
    x: number,
    y: number,
    z: number,
    r: number,
    color: number,
    gain = 2,
  ) {
    if (particles.count >= 768) return;
    obj.position.set(x, 120 - y, z);
    obj.scale.setScalar(r);
    obj.updateMatrix();
    particles.setMatrixAt(particles.count, obj.matrix);
    particles.setColorAt(
      particles.count++,
      tint.setHex(color).multiplyScalar(gain),
    );
  }
  function burst(x: number, y: number, f: number, r: number) {
    for (let i = 0; i < 36; i++) {
      const t = ((f + i * 17) % 31) / 31,
        theta = i * 2.4;
      dot(
        x + Math.cos(theta) * r * t,
        y + Math.sin(theta) * r * t - 5 * t * t,
        17 + (i % 6),
        (1 - t) * (i % 4 === 0 ? 3.8 : 1.3),
        i % 3 ? 0xff510a : 0xffdf83,
        1.7 - t * 1.4,
      );
    }
  }
  function update(s: State | undefined, portrait: boolean, yaw: number) {
    particles.count = 0;
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    const b = s?.boss;
    let shots = 0;
    for (const shot of volley.children) shot.visible = false;
    body.visible = false;
    if (!s || b?.id !== "boss_night_diver" || !b.parts?.length) return;
    const f = s.frame,
      dead = b.hp === 0,
      charge = b.phase === 0x99,
      stroke = b.phase === 0x73 ? -1 : b.phase === 0x72 ? 1 : 0;
    for (const p of b.parts) {
      if (p.kind === "explosion" && !portrait) {
        burst(p.x, p.y, f, 26);
        for (const i of p.oamIndices) {
          const o = s.debug.oam[i];
          if (o?.visible) burst(o.x + 4, o.y + 4, f + i, 14);
        }
      }
      if (p.kind === "boss_projectile" && !portrait) {
        if (shots === volley.children.length) volley.add(bolt.clone());
        const shot = volley.children[shots++];
        shot.visible = true;
        shot.position.set(p.x, 120 - p.y, 0);
        shot.rotation.z = Math.atan2(b.y - p.y, p.x - b.x);
      }
      if (p.kind !== "boss_night_diver") continue;
      body.visible = true;
      const shake = dead ? Math.sin(f * 2.8) : 0;
      body.position.set(p.x + shake, 120 - p.y + shake * 0.6, 0);
      body.rotation.y = (b.facing < 0 ? Math.PI : 0) - (portrait ? yaw : 0);
      joint("body").rotation.z = 0.22 * stroke + 0.045 * shake;
      joint("head").rotation.z = -0.12 * stroke + 0.05 * Math.sin(f * 0.14);
      for (let i = 0; i < 6; i++)
        joint(i ? "tail" + i : "tail").rotation.z =
          0.16 * Math.sin(f * 0.14 - i * 0.62) - stroke * 0.06;
      for (const side of ["L", "R"]) {
        const kick = (side === "L" ? 1 : -1) * Math.sin(f * 0.12);
        joint("arm" + side).rotation.z = charge
          ? 0.75
          : b.phase === 0x74
            ? 1.4
            : 0.25 + kick * 0.32;
        joint("elbow" + side).rotation.z = charge ? 0.84 : 0.24;
        joint("claw" + side).rotation.z = kick * 0.23;
        joint("leg" + side).rotation.z = kick * 0.32 - stroke * 0.2;
        joint("shin" + side).rotation.z = -0.26 - 0.2 * kick;
        joint("foot" + side).rotation.z = 0.13 * kick;
      }
      core.scale.setScalar((charge ? 40 : 29) + 7 * Math.sin(f * 0.44));
      jet.scale.setScalar(22 + 16 * Math.abs(stroke) + 5 * Math.sin(f * 0.57));
      for (const [mat, base] of metals) {
        mat.emissive.copy(base);
        if (dead)
          mat.emissive.add(tint.setRGB(0.6 + 0.47 * shake, 0.045, 0.002));
        else if (b.hitFlash) mat.emissive.add(tint.setRGB(.35, .026, .05));
        if (mat.name === "sonar")
          mat.emissive.multiplyScalar((charge ? 1.4 : 1) + .27 * Math.sin(f * .44));
      }
    }
  }
  return { update, dot, burst };
}
