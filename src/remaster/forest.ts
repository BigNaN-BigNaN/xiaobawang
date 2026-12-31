import * as T from "three";
import type { RemasterFrameState as State, PlatformSurface } from "../shared";

export const terrain = new Set([
  "forest_floor",
  "forest_vine",
  "base_deck",
  "overhead_pipe",
]);
type Place = (
  id: string,
  x: number,
  y: number,
  z: number,
  scale: number,
) => void;

export function forest(
  world: T.Group,
  assets: Record<string, T.Group>,
  place: Place,
) {
  const group = new T.Group();
  const trees = assets.forest_backdrop.clone(),
    distant = trees.clone();
  const wall = assets.base_backdrop.clone(),
    arena = assets.boss_arena_act3.clone();
  // Extend the inset wall lenses along their existing louvers, sharing the GLB buffers.
  const lenses: T.Mesh[] = [];
  wall.traverse((mesh) => {
    if (mesh instanceof T.Mesh && mesh.material.name === "amberAccent")
      lenses.push(mesh);
  });
  for (const lens of lenses) {
    const lip = lens.clone(false);
    lip.position.y += .54;
    lip.position.z += .02;
    lens.parent!.add(lip);
  }
  arena.position.x = 128;
  distant.scale.set(-1.65, 1.6, 0.53);

  group.add(distant, trees, wall, arena);
  group.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = false;
  });
  const shaft = new T.Vector3(128, 19, 8);
  const uniforms = {
    time: { value: 0 },
    beam: { value: shaft },
    water: { value: 256 },
    base: { value: false },
    vault: { value: false },
  };
  const fog = new T.Mesh(
    new T.PlaneGeometry(278, 260),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      // Add the mist everywhere. Only the recessed shades attenuate the wall behind them.
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      depthWrite: false,
      vertexShader: `varying vec2 p;
      void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        p=vec2(128.,120.)+vec2(128.,-120.)*gl_Position.xy/gl_Position.w;}`,
      fragmentShader: `varying vec2 p; uniform float time,water; uniform vec3 beam; uniform bool base,vault;
      float cone(float x,float source,float end,float h){
        float d=abs(x-mix(source,end,h))/(2.+(base?23.2:vault?22.:15.)*h);
        return exp(-d*d)*(1.-.65*h);
      }
      float slit(vec2 q) {
        vec2 d=abs(q);
        float edge=d.x+.65*d.y;
        float lens=(1.-smoothstep(4.,4.6,edge))*(1.-smoothstep(.32,.74,d.y));
        return 2.4*lens+.18*exp(-length(q*vec2(.34,1.)));
      }
      void main(){
        float t=time*.013;
        float mist=sin(.051*p.x+t)+.43*sin(.117*p.x-.63*t+.17*p.y);
        float haze=exp(-abs(p.y-184.+mist*8.)*.042);
        vec3 c=vec3(.009,.032,.023)*(.32+haze*(1.+.32*mist));
        bool woods=!(base||vault);
        float origin=woods ? -18. : (base ? 63. : 54.);
        float k=max(0.,(p.y-origin)/(210.-origin));
        float scatter=smoothstep(origin,origin+6.,p.y)*(.73+.1*mist);
        c+=scatter*(vec3(.18,.17,.062)*cone(p.x,woods?4.:34.,beam.x,k)
            +vec3(.054,.166,.108)*cone(p.x,woods?251.:223.,82.+48.*sin(.73*t),k));
        if(woods)c*=.71;
        if(base)c=c*.76+vec3(.002,.004,.003);
        if(vault){
          vec2 r=p-vec2(128.,108.);
          float a=atan(r.y,r.x);
          float d=length(r);
          float dial=exp(-abs(d-48.)*1.6)+exp(-abs(d-45.)*2.)*step(.5,cos(a*48.));
          c=c*.72+vec3(.54,.29,.045)*dial*step(.12,abs(sin(3.*a)));
        }
        float shade=0.;
        if(!woods){
          vec2 q=abs(vec2(abs(p.x-128.5)-94.5,p.y-origin));
          shade=.87*(1.-smoothstep(0.,.45,max(q.x+.5*q.y-6.,q.y-1.75)));
          c+=vec3(1.,.49,.08)*slit(p-vec2(34.,origin));
          c+=vec3(.18,1.,.55)*slit(p-vec2(223.,origin));
        }
        if(p.y>=water){
          float n=fract(sin(floor(p.y*.33)*56.12)*312.7);
          float w=sin(p.y*1.48+mist*1.8+t+n*4.)+sin(.23*p.x+.65*p.y-t+n*7.);
          c+=vec3(.05,.19,.14)*smoothstep(1.45,2.,w);
          c+=vec3(5.,9.,6.)*smoothstep(1.66,1.96,w);
        }
        gl_FragColor=vec4(c,shade);
      }`,
    }),
  );
  fog.position.set(128, 0, -18);
  const leaves = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0x92b968 }),
    38,
  );
  const treads = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ color: new T.Color(5.2, 3.2, 0.64) }),
    1024,
  );
  leaves.frustumCulled = treads.frustumCulled = false;
  group.add(fog, leaves, treads);
  world.add(group);
  const temp = new T.Object3D();
  function update(s?: State, surfaces?: PlatformSurface[]) {
    group.visible = !!s;
    if (!s) return;
    const woods = s.stageId === "3-1A",
      base = !woods && !s.isBossRoom;
    const f = s.frame,
      x = s.worldX;
    trees.visible = distant.visible = woods;
    arena.visible = s.isBossRoom;
    wall.visible = uniforms.base.value = base;
    trees.position.set(128, 0, 0);
    distant.position.set(128 - 8 * Math.sin(x * 0.005), 12, -145);
    wall.position.set(128, 0, 0);
    shaft.x = 153 + 57 * Math.sin(f * 0.011) + 17 * Math.sin(f * 0.027);
    uniforms.vault.value = s.isBossRoom;
    uniforms.time.value = f;
    uniforms.water.value = 256;
    treads.count = 0;
    leaves.visible = !base;
    if (!base) {
      for (let i = 0; i < 38; i++) {
        const a = i * 2.4 + f * 0.032;
        temp.position.set(
          ((i * 97 + f * 0.19) % 300) - 22 + 8 * Math.sin(a),
          132 - ((i * 31 + f * (0.21 + (i % 5) * 0.04)) % 264),
          -28 - (i % 13),
        );
        temp.rotation.set(a, a * 0.54, a * 0.78);
        temp.scale.set(1.6, 0.44, 0.17);
        temp.updateMatrix();
        leaves.setMatrixAt(i, temp.matrix);
      }
      leaves.instanceMatrix.needsUpdate = true;
    }
    if (s.isBossRoom || !surfaces) return;
    for (const surface of surfaces) {
      if (surface.layer === "dry_platform") continue;
      const pipe = surface.layer === "upper_bridge";
      const id = woods
        ? pipe
          ? "forest_vine"
          : "forest_floor"
        : pipe
          ? "overhead_pipe"
          : "base_deck";
      const size = id === "forest_vine" ? 16 : 32;
      for (let start = surface.x0; start <= surface.x1; start += size) {
        const width = Math.min(size, surface.x1 + 1 - start);
        place(
          id,
          start + width / 2,
          surface.y + (id === "overhead_pipe" ? 4 : 0),
          0,
          width / size,
        );
      }
    }
    temp.rotation.set(0, 0, -0.9);
    temp.scale.set(4, 0.85, 0.5);
    for (const tile of s.playfield) {
      if (tile.semantic === "water")
        uniforms.water.value = Math.min(uniforms.water.value, tile.clipTop);
      if (tile.semantic !== "conveyor" || tile.y !== tile.clipTop) continue;
      temp.position.set(tile.x + 1.5 + (f % 16) * 0.33, 112 - tile.y, 8.4);
      temp.updateMatrix();
      treads.setMatrixAt(treads.count++, temp.matrix);
    }
    if (treads.count) treads.instanceMatrix.needsUpdate = true;
  }
  return {
    update,
    shaft,
    dispose() {
      group.removeFromParent();
      for (const m of [fog, leaves, treads]) {
        m.geometry.dispose();
        m.material.dispose();
        if (m instanceof T.InstancedMesh) m.dispose();
      }
    },
  };
}
