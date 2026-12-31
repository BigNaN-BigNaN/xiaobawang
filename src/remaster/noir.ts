import * as T from "three";
import { report } from "./integrity";

// Only C2 copies use this program. Normal includes the normal map.
// vViewPosition points to the eye, both vectors are in view space.
export function noirMaterials(enabled: T.IUniform<boolean>, canyon = false, heat = { value: false }, forest = false) {
  const copies = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
  function material(id: string, source: T.MeshStandardMaterial) {
    if (!(source instanceof T.MeshStandardMaterial)) return source;
    const cached = copies.get(source);
    if (cached) return cached;
    const m = source.clone();
    copies.set(source, m);
    const boss = id === "boss_mantis",
      hero = id === "ryu",
      drone = id === "crawler" || id === "flyer",
      enemy = ["guard", "gunner", "crawler", "flyer"].includes(id),
      item = id === "container" || id.startsWith("pickup_") || id.startsWith("ninpo_"),
      diver = id === "boss_night_diver",
      actor = (forest && ["boss_beetle", "beetle_bolt", "water_leaper", "forest_gunner",
        "spore_turret", "leaper", "moving_platform", "spike_ball", "turret"].includes(id)) || hero || boss || enemy || item || diver || (canyon && [
        "canyon_ninja", "jet_trooper", "turret", "sand_trap", "spike_ball",
        "lava_geyser", "moving_platform", "falling_rock",
      ].includes(id)),
      deck = id === "floor_deck";
    const backdrop = forest && ["boss_arena_act3", "forest_backdrop", "base_backdrop"].includes(id);
    const forestEnemy = forest && actor && !hero && !item;
    const tint = boss
      ? new T.Color(1, 0.095, 0.065)
      : hero
        ? new T.Color(0.31, 0.82, 1)
        : new T.Color(0.36, 0.63, 0.76);
    m.color.multiplyScalar(actor ? 1.03 : deck ? 0.22 : 0.14);
    m.emissiveIntensity *= item ? 1 : actor ? 0.42 : 0.075;
    if (enemy && (["ember", "weakPulse"].includes(m.name) || (drone && m.name === "tracker"))) {
      m.emissive.setRGB(1, 0.018, 0.008);
      m.emissiveIntensity = drone ? 8.5 : 6;
    }
    if ((id === "container" || id === "pickup_orb") && m.name === "plasma")
      m.emissiveIntensity *= 1.5;
    if (id === "door_airlock" && m.name === "arc") m.emissiveIntensity = 1.6;
    if (id === "lab_backdrop") {
      if (m.name === "ember") m.emissiveIntensity = 5;
      if (m.name === "lab") m.emissiveIntensity = 0.65;
      m.color.multiplyScalar(1.7);
    }
    if (forest && !hero) {
      if (actor) tint.setRGB(1, .56, .11);
      else {
        tint.setRGB(.28, .94, .58);
        m.color.multiplyScalar(backdrop ? 1.18 : 2.1);
        m.envMapIntensity = backdrop ? .12 : .35;
        m.roughness = backdrop ? .92 : .74;
      }
      if (["blackShell", "darkShell"].includes(m.name)) {
        m.emissive.setRGB(.012, .022, .017);
        m.emissiveIntensity = 1;
      }
      if (["hotRed", "furnaceRed", "whiteTip", "amberAccent", "greenRim", "goldEdge"].includes(m.name)) {
        m.emissive.setHex(m.name === "whiteTip" ? 0xfff7d6 : m.name === "greenRim" ? 0x8affbe :
          m.name === "amberAccent" || m.name === "goldEdge" ? 0xffbd48 : 0xff2408);
        m.emissiveIntensity = actor ? 5
          : id === "forest_backdrop" ? .48
          : id === "base_deck" ? 6
          : id === "base_backdrop" ? 6.2
          : id === "boss_arena_act3" ? 5.8 : 4;
      }
      if (id === "forest_floor" || id === "base_deck") {
        if (m.name === "slate" || m.name === "steel") {
          m.emissive.setRGB(.006,.014,.011);
          m.emissiveIntensity = 1;
        }
        if (m.name === "moss") {
          m.emissive.setRGB(.08,.24,.11);
          m.emissiveIntensity = 1;
        }
      }
      if (id === "beetle_bolt") {
        m.transparent = true;
        m.depthWrite = false;
        m.depthTest = false;
      }
    }
    if (canyon && actor) tint.setRGB(0.19, 0.8, 1);
    if (diver) tint.setRGB(.48, .72, 1);
    if (canyon && !actor) {
      m.envMapIntensity = .12;
      m.roughness = .89;
      m.metalness *= .36;
    }
    if (diver && ["arc", "ember", "sonar", "weakPulse", "plasmaCut"].includes(m.name)) {
      m.emissive.setHex(0xff1848);
      m.emissiveIntensity = 6;
    }
    if (actor) {
      m.envMapIntensity = diver ? 1.25 : drone ? 4.2 : 3.1;
      m.roughness = Math.max(diver ? .52 : .28, m.roughness * (drone ? 0.63 : 0.79));
    }
    if (hero && (m.name === "indigo" || m.name === "silk")) {
      const hem = m.name === "silk";
      m.color.setHex(hem ? 0xb40822 : 0x930619);
      m.roughness = 0.9;
      m.envMapIntensity = 0.55;
      tint.setRGB(1, 0.032, 0.055);
      m.emissive.setRGB(1, 0.004, 0.017);
      m.emissiveIntensity = hem ? 0.38 : 0.27;
    }
    const serum = id === "chamber" && m.name === "serum";
    if (serum) {
      m.opacity = 0.46;
      m.depthWrite = false;
      m.emissive.setRGB(0.045, 0.85, 1);
      m.emissiveIntensity = 0.34;
    }
    if (deck) {
      m.roughness = 0.87;
      m.metalness = 0.23;
    }
    if (
      actor &&
      ["lacquer", "gunmetal", "graphite", "midnight"].includes(m.name)
    ) {
      m.emissive.setRGB(0.014, 0.023, 0.036);
      m.emissiveIntensity = 1;
    }
    if (hero && ["arc", "ionEdge", "blueSteelBlade"].includes(m.name)) {
      m.emissive.setRGB(0.34, 0.86, 1);
      m.emissiveIntensity = m.name === "blueSteelBlade" ? 1.35 : 6;
    }
    if (boss && ["ember", "plasmaCut", "weakPulse"].includes(m.name)) {
      m.emissive.setRGB(1, 0.008, 0.016);
      m.emissiveIntensity =
        m.name === "weakPulse" ? 10 : m.name === "ember" ? 7 : 6.6;
      if (m.name === "plasmaCut") m.side = T.DoubleSide;
    }
    if (id === "chamber" && m.name === "arc") {
      m.emissive.setRGB(0.17, 0.81, 0.99);
      m.emissiveIntensity = 2.3;
    }
    if (id === "boss_arena_act1" && m.name === "ember") {
      m.emissive.setRGB(1, 0.03, 0.01);
      m.emissiveIntensity = 5;
    }
    if (id === "boss_arena_act1" && m.name === "arc") {
      m.emissive.setRGB(0.3, 0.56, 0.74);
      m.emissiveIntensity = 0.64;
    }
    m.customProgramCacheKey = () => (forest ? "forest-v3/" : canyon ? "canyon-v2/" : "") + (serum ? "serum-v1/" : drone ? "noir-v2/" : "noir-v1/") + id;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.noirOn = enabled;
      if (canyon) shader.uniforms.caveHeat = heat;
      shader.uniforms.noirTint = { value: tint };
      function inject(chunk: string, code: string) {
        const token = "#include <" + chunk + ">",
          before = shader.fragmentShader;
        shader.fragmentShader = before.replace(token, code + "\n" + token);
        if (
          before === shader.fragmentShader ||
          before.indexOf(token) !== before.lastIndexOf(token)
        ) {
          const cause = Error(
            "Noir shader expected one " + token + " in " + id + "/" + m.name,
          );
          report({
            category: "bindingFailures",
            id,
            path: "/assets/models/" + id + ".glb",
            detail: cause.message,
            cause,
          });
          throw cause;
        }
      }
      if (backdrop) inject("opaque_fragment", `
        // Compress grazing reflections on broad facets without dimming signal lights.
        vec3 lit=max(outgoingLight-totalEmissiveRadiance,vec3(0.));
        outgoingLight=totalEmissiveRadiance+lit/(1.+lit*vec3(38.,22.,30.));
      `);
      if (forest && id === "forest_floor") inject("opaque_fragment", `
        float grain=.6+.4*sin(vViewPosition.x*.41+sin(vViewPosition.x*1.23));
        outgoingLight*=.45+.55*grain;
        outgoingLight+=vec3(3.6,7.2,3.2)*smoothstep(.65,.92,normal.y)*grain;
      `);
      if (canyon && ["dam_bridge", "cavern_floor", "spikes"].includes(id)) inject("opaque_fragment", `
        float under=clamp(dot(normalize(normal),normalize(mat3(viewMatrix)*vec3(.1,-1.,.18))),0.,1.);
        outgoingLight+=vec3(.74,.085,.009)*under*under*under*float(caveHeat)*${id === "cavern_floor" ? ".084" : "1."};
      `);
      inject("common", "uniform bool noirOn, caveHeat; uniform vec3 noirTint;");
      if (serum) inject("opaque_fragment", `
        // Undo the shallow Z scale of the instanced cylinder for optical depth.
        vec3 radial=normalize(normal*vec3(3.,1.,1.));
        float depthThroughFluid=clamp(abs(dot(radial,normalize(vViewPosition))),0.,1.);
        outgoingLight*=.06+.94*pow(depthThroughFluid,3.);
        diffuseColor.a*=.55+.45*depthThroughFluid;
        outgoingLight+=vec3(.07,.42,.5)*exp(-abs(radial.x+.68)*35.);
      `);
      inject(
        "opaque_fragment",
        `if(noirOn){
     vec3 N=normalize(normal);
     float nv=clamp(dot(N,normalize(vViewPosition)),0.,1.);
     vec3 L=normalize(mat3(viewMatrix)*vec3(-90.,170.,160.));
     float keyMask=smoothstep(.03,.68,clamp(dot(N,L),0.,1.));
     float edge=pow(1.-nv,3.6)*smoothstep(.005,.12,nv);
     ${drone ? "edge*=1.+1.2*smoothstep(.1,.8,N.y);" : ""}
     ${(canyon || forest) && (hero || id === "canyon_ninja") ? "edge+=.32*pow(1.-nv,1.7)*smoothstep(-.2,.65,N.y-N.x);" : ""}
     outgoingLight+=noirTint*min(${forestEnemy ? "0.56" : diver ? "0.46" : (canyon || forest) && actor ? "0.94" : drone ? "0.74" : actor ? "0.49" : "0.09"},edge*keyMask*${forestEnemy ? "2.45" : diver ? "1.9" : (canyon || forest) && actor ? "3.8" : actor ? "2.3" : "0.25"});
   }`,
      );
    };
    return m;
  }
  return {
    material,
    dispose() {
      copies.forEach((m) => m.dispose());
      copies.clear();
    },
  };
}
