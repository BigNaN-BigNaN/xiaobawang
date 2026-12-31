import * as T from "three";
import type { PlatformSurface } from "../shared";

export const mirrorLayer = 6;
export function reflectSource(object: T.Object3D) {
  object.traverse((o) => {
    if (o instanceof T.Mesh) o.layers.enable(mirrorLayer);
  });
}

export function wetDeck(scene: T.Scene, renderer: T.WebGLRenderer) {
  const camera = new T.PerspectiveCamera(),
    direction = new T.Vector3(),
    vp = new T.Matrix4();
  camera.layers.set(mirrorLayer);
  const rt = new T.WebGLRenderTarget(384, 360, {
    samples: 0,
    type: T.HalfFloatType,
  });
  const uniforms = {
    image: { value: rt.texture },
    stone: { value: false },
    mirrorVP: { value: vp },
    time: { value: 0 },
    shaft: { value: new T.Vector3() },
  };
  // A visible row contains at most 33 tile runs, including clipped ends.
  const transform = new T.Object3D();
  const edges = new T.InstancedMesh(
    new T.BoxGeometry(1, 1.05, 2),
    new T.ShaderMaterial({
      uniforms: { shaft: uniforms.shaft, stone: uniforms.stone },
      vertexShader: `
        varying vec3 lip;
        void main() {
          vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
          lip=vec3(p.x,position.y,uv.x*instanceMatrix[0].x);
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader: `
        uniform bool stone;
        uniform vec3 shaft;
        varying vec3 lip;
        void main() {
          float seam=smoothstep(0.,.85,abs(mod(lip.z+16.,32.)-16.));
          float light=1.-smoothstep(0.,shaft.y*2.5,abs(lip.x-shaft.x));
          float bevel=smoothstep(-.55,.25,lip.y);
          vec3 steel=vec3(.105,.195,.248)*(.52+.48*bevel+.32*light);
          if(stone){
            float chip=fract(sin(floor(lip.x*1.8+bevel)*13.57)*471.3);
            steel=vec3(.49,.72,1.)*(.16+.87*bevel)*(.36+.84*chip);
            seam=smoothstep(.08,.25,chip);
          }
          gl_FragColor=vec4(steel*mix(.44,1.,seam),1.);
        }`,
    }),
    33 * 26,
  );
  edges.frustumCulled = false;
  edges.count = 0;
  scene.add(edges);
  const surface = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform mat4 mirrorVP;
 varying vec4 projected;
 varying float horizon;
 varying vec3 point;
 void main(){
  vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
  point=p.xyz;
  projected=mirrorVP*p;
  vec4 edge=mirrorVP*vec4(p.xy,0.,1.);
  horizon=edge.y/edge.w*.5+.5;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
      fragmentShader: `
 uniform sampler2D image;
 uniform float time;
 uniform bool stone;
 uniform vec3 shaft;
 varying float horizon;
 varying vec4 projected;
 varying vec3 point;
 float hash(vec2 p){return fract(sin(dot(p,vec2(47.1,91.7)))*43758.54);}
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
  vec2 uv=projected.xy/projected.w*.5+.5;
  // Compress the reflected vertical footprint into the shallow visible steel apron.
  uv.y=horizon+(uv.y-horizon)*3.75;
  vec2 p=point.xz;
  float wet=smoothstep(.19,.72,.7*noise(p*vec2(.044,.092))+.3*noise(p*.29));
  if(stone) wet=smoothstep(.28,.68,.65*noise(p*vec2(.07,.19))+.35*noise(p*.43));
  vec2 slope=vec2(noise(p*vec2(.21,1.7)+time*.017),noise(p*vec2(.09,.76)-time*.026))-.5;
  vec3 n=normalize(vec3(slope.x*.022,1.,slope.y*.052));
  float f=pow(1.-clamp(dot(n,normalize(cameraPosition-point)),0.,1.),5.);
  uv+=n.xz*(1.38-.95*wet);
  if(projected.w<=0.||any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))discard;
  vec2 d=vec2(.004,.002)*(1.-wet);
  vec3 c=.5*texture2D(image,uv).rgb+.25*(texture2D(image,uv+d).rgb+texture2D(image,uv-d).rgb);
  float falloff=1.-smoothstep(92.,133.,point.z);
  float seam=1.-smoothstep(.02,.12,abs(fract(p.x/32.)-.5));
  float lightPatch=.55+.45*noise(vec2(p.x*.083,3.17));
  float glint=exp(-abs(p.y-6.)*.35)*(.58+.42*wet)*lightPatch*(1.-.75*seam);
  // Broken highlights where the overhead shaft meets the wet steel.
  float beam=exp(-pow(abs(p.x-shaft.x)/shaft.y,2.));
  float spec=beam*wet*(1.-.78*seam)*exp(-abs(slope.y)*19.);
  vec3 base=vec3(.005,.011,.018)*(.57+wet)*(1.-.55*seam);
  base+=vec3(.38,.82,1.)*spec*shaft.z;
  if(stone){
    vec3 rock=vec3(.008,.016,.032)*(.5+noise(p*.38));
    vec3 moon=vec3(.22,.46,.75)*(spec*shaft.z+glint*.38);
    gl_FragColor=vec4(rock+moon+c*(.44+.53*f),(.38+.55*wet)*falloff);
    return;
  }
  gl_FragColor=vec4(base+vec3(.20,.42,.56)*glint*.52+c*(.51+.69*f),(.66+.32*wet)*falloff);
 }`,
    }),
    33,
  );
  surface.frustumCulled = false;
  surface.rotation.x = -Math.PI / 2;
  surface.visible = false;
  scene.add(surface);
  // Separate shader keeps the lab and dam sources and uniforms unchanged.
  const original = surface.material;
  const marker = original.fragmentShader.indexOf("if(stone){");
  if (marker < 0) throw Error("Missing wet deck branch");
  const forestSheet = new T.ShaderMaterial({
    uniforms, vertexShader: original.vertexShader,
    transparent: original.transparent, depthWrite: original.depthWrite,
    side: original.side,
    fragmentShader: original.fragmentShader.slice(0, marker).replace("*3.75;", "*5.8;") + `
    vec3 plate=vec3(.006,.019,.014)*(.65+wet)*(1.-.48*seam);
    plate+=vec3(.65,.47,.12)*spec*shaft.z+vec3(.12,.46,.28)*glint;
    gl_FragColor=vec4(plate+c*(.53+.62*f),(.65+.31*wet)*falloff);
  }`,
  });
  return {
    primeForest() { surface.material = forestSheet; },
    reset() {
      surface.material = original;
      edges.count = surface.count = 0;
      surface.visible = false;
    },
    render(
      cam: T.PerspectiveCamera,
      frame: number,
      shaft: T.Vector3,
      enabled: boolean,
      surfaces?: PlatformSurface[],
      stone = false,
      forest = false,
    ) {
      surface.material = forest ? forestSheet : original;
      if (!surfaces) return 0;
      uniforms.shaft.value.copy(shaft);
      uniforms.stone.value = stone;
      let floorY = -Infinity;
      for (const s of surfaces) {
        if (forest && (s.materialHint !== "steel" || (s.layer === "primary_floor" && s.y !== 210))) continue;
        if (stone && (s.materialHint !== "stone" || s.layer === "upper_bridge")) continue;
        if (s.layer === "primary_floor") floorY = Math.max(floorY, s.y);
        if (s.layer !== "upper_bridge" && s.layer !== "ledge") continue;
        transform.position.set((s.x0 + s.x1 + 1) / 2, 120 - s.y + 0.12, 0);
        transform.scale.set(s.x1 + 1 - s.x0, 1, 1);
        transform.updateMatrix();
        edges.setMatrixAt(edges.count++, transform.matrix);
      }
      if (edges.count) edges.instanceMatrix.needsUpdate = true;
      const y = 120 - floorY + 0.1596834;
      if (!enabled || !Number.isFinite(floorY) || cam.position.y <= y) return 0;
      // The wet sheet extends toward the viewer over the deck fascia.
      surface.position.set(0, y + 0.012, 58.25);
      for (const s of surfaces) {
        if (forest && s.materialHint !== "steel") continue;
        if (stone && s.materialHint !== "stone") continue;
        if (s.layer !== "primary_floor" || s.y !== floorY) continue;
        transform.position.set((s.x0 + s.x1 + 1) / 2, 0, 0);
        transform.scale.set(s.x1 + 1 - s.x0, 139.5, 1);
        transform.updateMatrix();
        surface.setMatrixAt(surface.count++, transform.matrix);
      }
      surface.instanceMatrix.needsUpdate = true;
      uniforms.time.value = frame;
      cam.updateMatrixWorld();
      camera.projectionMatrix.copy(cam.projectionMatrix);
      // Aim the reflection frustum above the deck, retaining off-screen reflected sources.
      camera.projectionMatrix.elements[9] += 1.38;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.position.copy(cam.position);
      camera.position.y = 2 * y - cam.position.y;
      cam.getWorldDirection(direction);
      direction.y *= -1;
      camera.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      camera.up.x *= -1;
      camera.up.z *= -1;
      camera.lookAt(direction.add(camera.position));
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const old = renderer.getRenderTarget(),
        shadows = renderer.shadowMap.enabled;
      try {
        renderer.shadowMap.enabled = false;
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(old);
        renderer.shadowMap.enabled = shadows;
      }
      surface.visible = true;
      return 1;
    },
    dispose() {
      edges.removeFromParent();
      edges.geometry.dispose();
      edges.material.dispose();
      edges.dispose();
      surface.dispose();
      surface.removeFromParent();
      surface.geometry.dispose();
      original.dispose();
      forestSheet.dispose();
      rt.dispose();
    },
  };
}
