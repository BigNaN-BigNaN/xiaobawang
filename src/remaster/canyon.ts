import * as T from "three";
import type { RemasterFrameState as State } from "../shared";

export const noise = `
  vec2 seed(vec2 cell){
    vec3 q=fract(cell.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.xx+q.yz)*q.zy);
  }
  float field(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(seed(i).x,seed(i+vec2(1,0)).x,f.x),
               mix(seed(i+vec2(0,1)).x,seed(i+1.).x,f.x),f.y);
  }`;

const lava = `
  uniform float time,offset;
  varying vec2 p;
  ${noise}
  float gapAt(vec2 u){
    vec2 cell=floor(u), f=fract(u);
    float first=8., second=8.;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
      vec2 k=vec2(i,j);
      vec2 v=k+.08+.84*seed(cell+k)-f;
      float d=dot(v,v);
      second=min(second,max(first,d));
      first=min(first,d);
    }
    return sqrt(second)-sqrt(first);
  }
  float fbm(vec2 u){
    return .55*field(u)+.29*field(u*2.27+9.)+.16*field(u*5.31);
  }
  void main(){
    vec2 u=(p+vec2(offset-time*.018,0.))*vec2(.031,.097);
    float grain=field(u*12.);
    u+=.69*vec2(fbm(u*1.3),fbm(u*1.7+17.))+.052*grain;
    float heat=smoothstep(.24,.75,fbm(u*.84+time*.002));
    float a=gapAt(u), b=gapAt(u*2.58+7.);
    float d=min(a,b*2.6)/(.29+1.42*heat);
    float vein=1.-smoothstep(.047,.116,d);
    float core=1.-smoothstep(.004,.067,d);
    float pool=(1.-smoothstep(.032,.165,max(a,b)))*smoothstep(.32,.86,heat);
    vec3 crust=vec3(.013,.006,.009)*(.4+grain)+vec3(.069,.005,.001)*exp(-d*13.);
    vec3 fire=vec3(.61,.009,.001)+vec3(3.3,.31,.005)*core*heat;
    float peak=pool+.42*smoothstep(.55,.94,core*heat);
    gl_FragColor=vec4(mix(crust,fire,vein)+vec3(7.,4.6,.55)*peak,1.);
  }`;

export function canyon(
  world: T.Group,
  assets: Record<string, T.Group>,
  mist: T.SpriteMaterial,
) {
  const gate = assets.boss_arena_act2.clone(),
    mesa = assets.canyon_backdrop.clone();
  gate.position.set(128, -16, -96);
  // Align the paired sluice outlets (local X ±52) with the nearer curtains.
  gate.scale.set(2.28, 1.34, 1.34);
  mesa.scale.setScalar(1.22);
  const water = new Set<T.Texture>();
  const falls = [16, 240].map((x) => {
    const o = assets.waterfall_column.clone();
    o.position.set(x, -23, -64);
    o.scale.set(1.26, 2.8, 1);
    return o;
  });
  for (const g of [gate, ...falls, mesa]) {
    world.add(g);
    g.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.castShadow = false;
      const mat = (o.material = o.material.clone());
      mat.color.multiplyScalar(g === mesa ? 0.17 : 0.24);
      mat.envMapIntensity = 0.14;
      mat.emissiveIntensity *= 0.32;
      if (mat.name === "cascade") {
        mat.opacity = 0.48;
        mat.emissive.setRGB(.07, .19, .32);
        mat.emissiveIntensity = .62;
        mat.side = T.FrontSide;
        mat.normalMap = null;
        mat.roughnessMap = null;
        mat.roughness = 0.42;
        mat.transparent = true;
        if (mat.map) {
          mat.map.wrapT = T.RepeatWrapping;
          water.add(mat.map);
        }
      }
    });
  }
  const fog = Array.from({ length: 16 }, () => {
    const sprite = new T.Sprite(mist.clone());
    world.add(sprite);
    return sprite;
  });
  const time = { value: 0 },
    offset = { value: 0 };
  const moon = new T.Mesh(new T.PlaneGeometry(360, 364), new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      varying vec2 v;
      void main(){
        v=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 v;
      ${noise}
      void main(){
        vec2 q=(v-vec2(0.,96.))/33.;
        float r=length(q);
        vec2 drift=v*vec2(.016,.095);
        float cloud=.55*field(drift+vec2(time*.001,0.))+
                    .3*field(drift*2.7-vec2(time*.0016,0.))+.15*field(drift*6.);
        vec3 sky=vec3(.004,.013,.034)+vec3(.055,.139,.23)*exp(-r*.64)*(.28+cloud);
        sky+=vec3(.17,.34,.53)*exp(-abs(r-1.)*2.9);
        if(r<1.03){
          vec2 rock=q*(1.+.21*r*r);
          float maria=.51*field(rock*3.)+.31*field(rock*10.)+.18*field(rock*34.);
          vec2 pit=fract(rock*4.)-.25-.5*seed(floor(rock*4.));
          float crater=length(pit);
          float relief=.25*smoothstep(.09,.17,crater)+.2*exp(-abs(crater-.16)*51.);
          vec3 disc=vec3(.82,1.32,1.72)*(.23+1.45*maria+relief+.53*r*r);
          sky=mix(sky,disc,1.-smoothstep(.986,1.012,r));
        }
        sky=mix(sky,vec3(.009,.022,.048),.69*smoothstep(.48,.85,cloud));
        if(v.y<50.){
          float haze=exp(-abs(v.x)*.033)*(.42+cloud);
          sky+=vec3(.046,.108,.19)*haze;
          for(int i=0;i<3;i++){
            float k=float(i), x=v.x*.057+31.*k;
            float ridge=abs(v.x)*.72-25.-k*27.+34.*field(vec2(x,3.))+9.*field(vec2(x*5.,7.))+3.*field(vec2(x*17.,1.));
            float depth=ridge-v.y;
            vec3 rock=vec3(.013,.034,.068)*(.98-.36*k+.65*haze*smoothstep(0.,26.,depth));
            sky=mix(sky,rock,smoothstep(0.,.8,depth));
          }
        }
        gl_FragColor=vec4(sky,1.);
      }`,
    transparent: true, depthWrite: false,
  }));
  moon.position.set(128, 0, -165);
  moon.renderOrder = -10;
  const glow = new T.Mesh(new T.PlaneGeometry(256, 16), new T.ShaderMaterial({
    uniforms: { time, offset },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v; void main(){
      v=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 v; uniform float time,offset;
      ${noise}
      void main(){
        float w=field(vec2(v.x*18.+offset*.07,v.y-time*.023));
        gl_FragColor=vec4(.74,.075,.006,pow(1.-v.y,3.)*(.12+.53*w));
      }`,
  }));
  glow.position.x = 128;
  world.add(moon, glow);
  // The front boundary of each stream lies on z=0. Use shared world coordinates
  // so adjacent strips remain seamless across CHR and scroll splits.
  for (const name of ["lava", "lavaMask", "conveyor"]) {
    const group = (assets[name] = new T.Group());
    group.add(
      new T.Mesh(
        new T.PlaneGeometry(8, 8, 4, 4),
        new T.ShaderMaterial({
          uniforms: { time, offset },
          vertexShader: `uniform float time,offset;varying vec2 p;void main(){
 vec4 w=instanceMatrix*vec4(position,1.);p=w.xy;
 // Pull the surface back between seams, retaining exact scanline boundaries.
 w.z-=sin(uv.x*3.14159265)*sin(uv.y*3.14159265)*(1.2+.9*sin((p.x+offset)*.4+p.y-time*.15));
 gl_Position=projectionMatrix*modelViewMatrix*w;
 // Keep the projected clipTop edge fixed while masking actors at every depth.
 ${name === "lavaMask" ? "gl_Position.z = -0.99 * gl_Position.w;" : ""}
}`,
          fragmentShader: name !== "conveyor" ? lava : `uniform float time,offset;varying vec2 p;
 void main(){
 float x=p.x+offset-time*.56;
 float y=p.y+1.4*sin(x*.17+time*.06)+.5*sin(x*.55-time*.11);
 y+=.7*sin(.18*y+.04*x+time*.058)+.38*sin(y*1.7+x*.44);float n=sin(y*.85+x*.11)+.5*sin(y*2.3+x*.4)+.3*cos(4.*y-.17*x);
 float g=fract(sin(dot(floor(vec2(x,y)*2.),vec2(17.7,93.2)))*1321.);
 float h=smoothstep(-.8,1.6,n+.35*g);
 gl_FragColor=vec4(mix(vec3(.31,.115,.03),vec3(1.15,.66,.21),.68*h+.32*g),1.);}`,
        }),
      ),
    );
  }
  function update(s: State | undefined, light: T.PointLight) {
    const show = s?.act === 2,
      desert = show && s.stageId === "2-1",
      arena = show && s.stageId === "2-3";
    glow.visible = false;
    moon.visible = gate.visible = arena;
    mesa.visible = desert;
    for (const o of falls) o.visible = arena;
    const f = s?.frame ?? 0;
    for (const [i, o] of fog.entries()) {
      o.visible = !!(arena || desert);
      if (!o.visible) continue;
      const t = ((f + i * 43) % 173) / 173;
      o.position.set(
        arena ? (i % 2 ? 240 : 16) + 22 * Math.sin(i + t * 2 * Math.PI) : 300 - 360 * t,
        arena ? -96 + 5 * Math.sin(i + t * Math.PI * 2) : -58 + 35 * Math.sin(i + t),
        arena ? -54 : -36,
      );
      o.scale.set(arena ? 96 : 80, arena ? 23 + 5 * Math.sin(i + t * Math.PI * 2) : 16, 1);
      o.material.color.setHex(arena ? 0xbdfaff : 0xffb975);
      o.material.opacity = arena ? .12 + .04 * Math.sin(i + f * .02) * Math.sin(t * Math.PI) : .38 * Math.sin(t * Math.PI);
    }
    if (!show) return;
    time.value = f;
    offset.value = s.worldX ?? 0;
    mesa.position.set(128 - 24 * Math.sin(offset.value * 0.005), -121, -116);
    for (const tex of water) {
      tex.offset.y = ((f * 3) % 125) / 125;
      tex.updateMatrix();
    }
    if (!arena && !desert) {
      light.color.setHex(0xff3409);
      light.distance = 185;
      light.intensity = 5900 + 900 * Math.sin(f * 0.048);
      light.position.set(128, -108, 24);
    }
  }
  return Object.assign(update, {
    glow,
    dispose() {
      glow.geometry.dispose();
      glow.material.dispose();
      moon.geometry.dispose();
      moon.material.dispose();
      for (const id of ["lava", "lavaMask", "conveyor"]) {
        const mesh = assets[id].children[0] as T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  });
}
