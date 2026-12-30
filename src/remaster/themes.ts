import * as T from "three";
import type { Theme } from "../shared";
// Zenith, horizon, key, rim, particle tint, fall speed and streak length.
const palette: Record<Theme, number[]> = {
  lab: [0x03091b, 0x235582, 0xffe4d5, 0x40bcff, 0x98d6ff, 3.4, 5],
  canyon: [0x091833, 0x5895af, 0xcceeff, 0x87ffff, 0xdefcff, -0.28, 1.2],
  forest: [0x04161f, 0x266955, 0xe3ffcf, 0x77ffc8, 0xbddd54, 0.43, 2],
  cavern: [0x180714, 0x9e311c, 0xffcd95, 0xff5020, 0xff6712, -1, 1],
  factory: [0x141c29, 0x735745, 0xffebc5, 0xff8c33, 0xffbe44, 1.6, 3],
  fortress: [0x030e13, 0x095569, 0xb2efff, 0x09eeff, 0x45ffff, -2.8, 7],
  ark: [0x140831, 0x693589, 0xffedc9, 0xc580ff, 0xffdc6a, -0.35, 1],
  theater: [0x020511, 0x172034, 0xe6ecff, 0x638bff, 0, 0, 0],
};
export function atmosphere(
  scene: T.Scene,
  key: T.DirectionalLight,
  rim: T.DirectionalLight,
) {
  const uniforms = {
    topColor: { value: new T.Color() },
    bottom: { value: new T.Color() },
    ridge: { value: 0 },
    pan: { value: 0 },
    time: { value: 0 },
    speed: { value: 0 },
    len: { value: 0 },
    tint: { value: new T.Color() },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(1200, 600),
    new T.ShaderMaterial({
      uniforms,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform vec3 topColor,bottom;uniform float ridge,pan;
 float hash(float x){return fract(sin(x*65.37)*6371.2);}
 float noise(float x){return mix(hash(floor(x)),hash(floor(x)+1.),fract(x));}
 float peak(float x){return .088*noise(x)+.036*noise(3.1*x)+.015*noise(11.*x)+.006*noise(40.*x);}
 void main(){
 vec3 c=mix(bottom,topColor,smoothstep(.42,.73,v.y));
 if(ridge>0.){
 float sun=distance((v-vec2(.573,.603))*vec2(2.,1.),vec2(0.));
 c+=vec3(.25,.46,.63)*(.001/(.0008+sun*sun)+1.-smoothstep(.022,.023,sun));
 for(int i=0;i<4;i++){
 float k=float(i),x=v.x*(12.+k*4.)+k*72.+pan*(.001+k*.002);
 float h=.516-k*.048+peak(x);
 float d=h-v.y;
 float n=(peak(x+.006)-peak(x-.006))*55.;
 vec3 rock=mix(bottom,topColor,.3+.17*k)*(.68+.29*n+.16*noise(200.*x+v.y*381.));
 rock+=vec3(.5,.74,.86)*smoothstep(.54,.61,h-d*.5+n*.026);
 if(d>0.)c=mix(rock,bottom,.33*smoothstep(0.,.064,d));
 }}
 gl_FragColor=vec4(c,1.);}`,
    }),
  );
  sky.position.set(128, 0, -220);
  const geo = new T.BufferGeometry(),
    a = new Float32Array(360 * 6);
  for (let i = 0; i < 360; i++)
    for (let j = 0; j < 2; j++)
      a.set(
        [(i * 137.5) % 340, (i * 57) % 257, ((i * 113) % 148) - 80],
        6 * i + j * 3,
      );
  geo.setAttribute("position", new T.BufferAttribute(a, 3));
  const rain = new T.LineSegments(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        "uniform float speed,time,len;void main(){float k=float(gl_VertexID%2)*len;vec3 p=position;p.x=mod(p.x-time*.32,340.)-42.+.17*k;p.y=mod(p.y-time*speed,257.)-130.+k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
      fragmentShader:
        "uniform vec3 tint;void main(){gl_FragColor=vec4(tint,.24);}",
    }),
  );
  rain.frustumCulled = false;
  const alert = new T.PointLight(0xff183b, 0, 94),
    light = new T.PointLight(0x44ffef, 0, 75);
  scene.add(sky, rain, alert, light);
  return (theme: Theme, f: number, active: boolean, pan = 0) => {
    const [top, bottom, k, r, t, s, l] = palette[theme];
    key.color.setHex(k);
    rim.color.setHex(r);
    uniforms.topColor.value.setHex(top);
    uniforms.bottom.value.setHex(bottom);
    uniforms.tint.value.setHex(t);
    uniforms.pan.value = pan;
    uniforms.ridge.value = theme === "canyon" ? 1 : 0;
    uniforms.time.value = f;
    uniforms.speed.value = s;
    uniforms.len.value = l;
    sky.visible = theme === "theater" || active;
    rain.visible = active;
    alert.position.set(active ? 198 : -95, 54, 14);
    alert.intensity = 780 + 660 * Math.sin(f * 0.09);
    light.position.set(active ? 58 : 90, 12, 18);
    light.intensity = 620 + 240 * Math.cos(f * 0.05);
    return light;
  };
}
