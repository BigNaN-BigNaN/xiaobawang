import { noirMaterials } from "./noir";
import { mirrorLayer, reflectSource, wetDeck } from "./wetDeck";
import { labEffects } from "./labEffects";
import { canyon, noise as canyonNoise } from "./canyon";
import { blackPalette, playfieldBlack } from "./black";
import { combat, plasmaBolt } from "./diver";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { mantis } from "./mantis";
import { pose, blades } from "./pose";
import { atmosphere, labShafts } from "./themes";
import { resource } from "../ui/resources";
import { beetles } from "./beetle";
import { forest, terrain as forestTerrain } from "./forest";
import { checkBindings, report, forestModels } from "./integrity";
declare const __MODELS__: { id: string; file: string }[];
export const debugRender = {
  bloomEnabled: true,
  rimEnabled: true,
  reflectionEnabled: true,
  mirrorPasses: 0,
  lastReset: "",
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
};
const sharedPickups = new Set([
  "pickup_energy",
  "pickup_energy_full",
  "pickup_energy_max",
  "pickup_shuriken",
  "pickup_fire_up",
  "pickup_fire_dragon",
  "pickup_fire_wheel",
  "pickup_vacuum_wave",
]);
export function forestModel(kind: string) {
  if (kind === "hero") return "ryu";
  if (kind === "boss_projectile") return "beetle_bolt";
  if (sharedPickups.has(kind)) return "pickup_ninpo";
  if (kind === "ninpo_fire_up") return "ninpo_fire_dragon";
  if (kind === "ninpo_vacuum_wave") return "ninpo_vacuum";
  return kind;
}
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  type VisualResetReason,
  sampleSprite,
  type RemasterFrameState as State,
  type EmulatorDebugSnapshot as Debug,
} from "../shared";
import { grid } from "../emulator/ng3";

const sizes: Record<string, number[]> = {
  desert_floor: [32, 32, 0],
  cavern_floor: [32, 32, 0],
  canyon_floor: [32, 32, 0],
  dam_bridge: [32, 8, 0],
  canyon_wall: [32, 32, -42],
  cavern_wall: [32, 32, -44],
  cave_pipe: [16, 64, -59],
  spikes: [16, 32, 0],
  lava: [256, 8, 0],
  lavaMask: [256, 32, 0],
  conveyor: [256, 8, 0],
  door_airlock: [56, 64, -12],
  floor_deck: [32, 240, 0],
  steel_girder: [16, 16, -16],
  wall_block: [16, 8, -28],
  chamber: [8, 8, -7],
  bracket: [8, 8, -3],
  valve: [16, 16, -19],
  vertical: [16, 32, -21],
  overhead_pipe: [32, 8, -2],
  copper_pipe: [32, 8, -20],
};
export async function stage(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  perf: { renderer: string; software: boolean },
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const gl = renderer.getContext(),
    info = gl.getExtension("WEBGL_debug_renderer_info");
  perf.renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  perf.software = /swift_?shader|llvmpipe|softpipe|software rasterizer/i.test(
    perf.renderer,
  );
  const shadowSize = perf.software ? 512 : 1024;
  renderer.info.autoReset = false;
  renderer.setSize(768, 720, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 256 / 240, 1, 1600);
  const D = 120 / Math.tan(T.MathUtils.degToRad(13));
  const composer = new EffectComposer(
    renderer,
    new T.WebGLRenderTarget(768, 720, {
      // A single HDR sample avoids driver-dependent resolve rounding on layered waterfalls.
      samples: 0,
      type: T.HalfFloatType,
    }),
  );
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(384, 360), 0.46, 0.35, 0.83);
  // EffectComposer.addPass resets a pass to the full target dimensions.
  composer.addPass(bloom);
  bloom.setSize(384, 360);
  composer.addPass(new OutputPass());
  {
    const aa = new ShaderPass(FXAAShader);
    aa.uniforms.resolution.value.set(1 / 768, 1 / 720);
    composer.addPass(aa);
  }

  const background = new T.Color();
  scene.background = background;
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pm.fromScene(room, 0.04).texture;
  pm.dispose();
  room.dispose();
  scene.environmentIntensity = 0.55;
  const key = new T.DirectionalLight(0xffe3c4, 2.6),
    rim = new T.DirectionalLight(0x5adfff, 4);
  key.position.set(-90, 170, 160);
  rim.position.set(95, 90, -80);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(key.shadow.camera, {
    left: -190,
    right: 190,
    top: 190,
    bottom: -190,
  });
  key.shadow.normalBias = 0.18;
  const hemi = new T.HemisphereLight(0x3a5d8a, 0x2a1a18, 0.42);
  scene.add(key, rim, hemi);
  const rimOn = { value: true },
    noir = noirMaterials(rimOn),
    caveHeat = { value: false },
    canyonNoir = noirMaterials(rimOn, true, caveHeat),
    moonShaft = new T.Vector3(128, 26, 4.6);
  const canyonTerrain = new Set(["desert_floor", "cavern_floor", "canyon_floor", "dam_bridge", "spikes"]);
  const deck = wetDeck(scene, renderer);
  const atmosphereAt = atmosphere(scene, key, rim);
  const loader = new GLTFLoader(),
    assets: Record<string, T.Group> = Object.create(null);
  const loadModel = async (name: string, path: string) => {
    const response = await resource(path);
    if (!response.ok)
      throw Error("HTTP " + response.status + " " + response.statusText);
    const g = (await loader.parseAsync(await response.arrayBuffer(), "")).scene;
    checkBindings(name, path, g);
    g.traverse((o) => {
      if (o instanceof T.Mesh) {
        if (
          name === "overhead_pipe" &&
          o.material instanceof T.MeshStandardMaterial &&
          o.material.name === "chrome"
        ) {
          const steel = o.material.clone();
          steel.color.multiplyScalar(0.62);
          steel.roughness = Math.max(0.48, steel.roughness);
          steel.envMapIntensity = 0.58;
          steel.emissiveIntensity = 0.5;
          o.material = steel;
        }
        if (name === "ryu" && o.material instanceof T.MeshStandardMaterial) {
          const m = o.material;
          if (m.name === "blueSteelBlade") m.emissive.setRGB(0.025, 0.42, 0.95);
          if (m.name === "ionEdge" || m.name === "giltRune")
            m.emissiveIntensity = 5;
        }
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    assets[name] = g;
  };
  function placeholder() {
    const g = new T.Group();
    g.userData.placeholder = true;
    g.add(
      new T.Mesh(
        new T.IcosahedronGeometry(4, 1),
        new T.MeshStandardMaterial({
          color: 0x407391,
          metalness: 0.65,
          roughness: 0.28,
        }),
      ),
      new T.Mesh(
        new T.TorusGeometry(5, 0.64),
        new T.MeshStandardMaterial({ emissive: 0xff6019 }),
      ),
    );
    return g;
  }
  function replaceMissing(id: string, path: string, cause: unknown) {
    const detail =
      cause instanceof Error ? cause.stack || cause.message : String(cause);
    report({ category: "missingRequiredModels", id, path, detail, cause });
    const group = (assets[id] = placeholder());
    report({ category: "placeholderReplacements", id, path, detail });
    checkBindings(id, path, group);
  }
  await Promise.all(
    __MODELS__.map(async ({ id, file }) => {
      const path = "/assets/models/" + file;
      try {
        if (file !== id + ".glb" || !/^[a-z0-9_]+\.glb$/.test(file))
          throw Error("Invalid model mapping: " + id + " -> " + file);
        await loadModel(id, path);
      } catch (error) {
        replaceMissing(id, path, error);
      }
    }),
  );
  // Generated terrain and the vertical tile classification have no GLB.
  for (const id of [
    ...Object.keys(sizes).filter(
      (id) =>
        !["vertical", "lava", "lavaMask", "conveyor", "cave_pipe"].includes(id),
    ),
    "ryu",
    "crt",
    "lab_backdrop",
    "specimen",
    "fg_truss",
    "boss_mantis",
    "boss_arena_act1",
    "boss_night_diver",
    "boss_arena_act2",
    ...forestModels,
    "canyon_backdrop",
    "waterfall_column",
    "pickup_orb",
    "pickup_heal",
    "pickup_ninpo",
    "pickup_sword",
    "pickup_invincible",
    "pickup_1up",
    "guard",
    "crawler",
    "flyer",
    "gunner",
    "container",
    "canyon_ninja",
    "turret",
    "jet_trooper",
    "moving_platform",
    "falling_rock",
    "spike_ball",
    "sand_trap",
    "lava_geyser",
    "ninpo_shuriken",
    "ninpo_windmill",
    "ninpo_fire_dragon",
    "ninpo_fire_wheel",
    "ninpo_vacuum",
  ]) {
    if (!assets[id])
      replaceMissing(
        id,
        "/assets/models/" + id + ".glb",
        Error("Missing manifest entry"),
      );
  }
  const unknown = new Set<string>(),
    substituted = new Set<string>();
  const crt = assets.crt,
    world = new T.Group();
  scene.add(crt, world);
  const tex = new T.CanvasTexture(source);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.NearestFilter;
  tex.minFilter = T.NearestFilter;
  tex.generateMipmaps = false;
  const glass = new T.PlaneGeometry(201, 188, 48, 40),
    v = glass.attributes.position;
  for (let i = 0; i < v.count; i++)
    v.setZ(i, 7 - 3 * ((v.getX(i) / 100) ** 2 + (v.getY(i) / 94) ** 2));
  glass.computeVertexNormals();
  const screen = new T.Mesh(
    glass,
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  screen.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\ndiffuseColor.rgb*=1.12+.075*sin(vMapUv.y*1507.96);",
    );
  };
  screen.position.y = 3;
  const sheen = new T.Mesh(
    glass,
    new T.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.026,
      depthWrite: false,
      color: 0x799aba,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.12,
    }),
  );
  sheen.position.set(0, 3, 0.1);
  const reflection = new T.Mesh(
    new T.PlaneGeometry(205, 56),
    new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.2 }),
  );
  reflection.scale.y = -1;
  reflection.position.y = -138;
  crt.add(screen, sheen, reflection);
  const glow = (color: number) =>
    new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
  const arc = new T.BufferGeometry(),
    positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 72; i++) {
    const u = i / 72,
      a = -0.22 + u * 1.35,
      taper = Math.sin(Math.PI * u);
    for (const [j, depth] of [1, 0.36, 0.09, 0].entries()) {
      const r = 31 - depth * 8 * taper;
      positions.push(r * Math.cos(a), r * Math.sin(a), 0);
      colors.push(
        ...[
          [0.02, 0.04, 1, 0],
          [0.03, 0.3, 1, 0.34],
          [0.24, 0.91, 1, 0.94],
          [1, 1, 1, 1],
        ][j],
      );
      const k = i * 4 + j;
      if (i && j) indices.push(k - 5, k - 1, k, k - 5, k, k - 4);
    }
  }
  arc.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  arc.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  arc.setIndex(indices);
  // The broad wash, sharp edge and two broken filaments share one indexed mesh.
  const crescent = new T.BufferGeometry();
  positions.length = colors.length = indices.length = 0;
  const wash = [0, 0.06, 0.24, 0.9];
  const inset = [10, 4.6, 1.5, 0];
  for (let band = 0; band < 3; band++) {
    const lanes = band ? 2 : 4;
    for (let i = 0; i <= 72; i++) {
      const t = i / 72, taper = Math.sin(Math.PI * t);
      const a = band === 0 ? -0.43 + t * 1.87
        : band === 1 ? -0.56 + t * 1.54 : -0.08 + t * 1.66;
      for (let j = 0; j < lanes; j++) {
        const k = positions.length / 3;
        let r = 32;
        if (band) {
          r -= (band === 1 ? 3.6 + 2.1 * t : 8.7 - 3.6 * t)
            + 0.56 * Math.sin(5 * t + band) + j * 0.42 * taper;
          colors.push(0.025, 0.74, 1, 0.32 * taper);
        } else {
          r -= inset[j] * taper;
          colors.push(
            [0, 0.01, 0.12, 1][j],
            [0.24, 0.59, 0.9, 1][j],
            1,
            wash[j] * Math.min(1, 10 * t, 10 * (1 - t)),
          );
        }
        positions.push(r * Math.cos(a), 0.83 * r * Math.sin(a), 0);
        if (i && j) {
          const prev = k - lanes;
          indices.push(prev - 1, k - 1, k, prev - 1, k, prev);
        }
      }
    }
  }
  crescent.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  crescent.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  crescent.setIndex(indices);
  const bladeGlow = glow(0xffffff);
  bladeGlow.vertexColors = true;
  bladeGlow.toneMapped = false;
  const trail = new T.Mesh(arc, bladeGlow);
  for (let i = 0; i < 19; i++) {
    const mote = new T.Mesh(new T.OctahedronGeometry(0.3), glow(0x7adfff));
    mote.scale.x = 1 + (i % 4);
    trail.add(mote);
  }
  const glowMap = new T.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64);
  for (let i = 0; i < 4096; i++)
    glowMap.image.data.set(
      [
        255,
        255,
        255,
        Math.round(
          145 *
            Math.max(0, 1 - Math.hypot((i % 64) - 32, (i >> 6) - 32) / 32) ** 2,
        ),
      ],
      4 * i,
    );
  glowMap.needsUpdate = true;
  const contactMaterial = new T.SpriteMaterial({
    map: glowMap,
    color: 0x010206,
    transparent: true,
    depthWrite: false,
  });
  const aura = new T.SpriteMaterial({
    map: glowMap,
    color: 0xff1973,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  world.add(trail);
  const flash = new T.PointLight(0x65eaff, 0, 66),
    lamps = [0, 1, 2, 3].map(() => new T.PointLight(0xff246f, 0, 38));
  world.add(flash, ...lamps);
  const sparks = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      glow(0xffba48),
      48,
    ),
    halo = new T.Mesh(new T.RingGeometry(9, 10, 40), glow(0x50ffda));
  world.add(sparks, halo);
  let pixels: T.InstancedMesh | undefined;
  function voxelPool() {
    const pixels = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({ roughness: 0.58 }),
      70000,
    );
    pixels.frustumCulled = false;
    world.add(pixels);
    return pixels;
  }
  sparks.frustumCulled = false;

  const transform = new T.Object3D(),
    color = new T.Color();
  let blackBackdrop = false;
  function relief(
    d: Debug,
    y: number,
    x: number,
    w: number,
    index: number,
    z: number,
  ) {
    if (!pixels) return;
    const rgb = d.rgb[(d.lines[y]?.palette ?? d.palette)[index] & 63];
    if (blackBackdrop && z < 0 && rgb === 0) return;
    const depth = 1 + (index & 3) * 0.3;
    transform.position.set(x + w / 2, 119.5 - y, z + depth / 2);
    transform.scale.set(w, 1, depth);
    transform.updateMatrix();
    pixels.setMatrixAt(pixels.count, transform.matrix);
    pixels.setColorAt(
      pixels.count++,
      color.setHex(rgb).multiplyScalar(z < 0 && index > 0 ? 1.6 : 1),
    );
  }
  const pools = new Map<string, T.Group>(),
    batches = new Map<string, T.InstancedMesh[]>();
  const matrix = new T.Matrix4();
  function moduleAt(
    name: string,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    angle = 0,
  ) {
    let batch = batches.get(name);
    if (!batch) {
      batch = [];
      assets[name].updateMatrixWorld(true);
      assets[name].traverse((o) => {
        if (o instanceof T.Mesh) {
          const mat = o.material;
          // Keep actor silhouettes in front of the relief without moving their anchors.
          if (name.endsWith("_floor") || name === "dam_bridge") {
            mat.polygonOffset = true;
            mat.polygonOffsetUnits = 1250;
          }

          const m = new T.InstancedMesh(o.geometry, mat, 1024);
          m.userData.base = mat;
          if (name === "chamber") reflectSource(m);
          m.frustumCulled = false;
          m.userData.local = o.matrixWorld.clone();
          m.count = 0;
          m.receiveShadow = true;
          m.castShadow =
            !name.endsWith("_wall") &&
            !["wall_block", "lava", "lavaMask", "conveyor"].includes(name);
          world.add(m);
          batch!.push(m);
        }
      });
      batches.set(name, batch);
    }
    transform.position.set(x, 120 - y, z);
    transform.scale.set(w, h, name === "chamber" ? 2.5 : 1);
    transform.rotation.z = angle;
    transform.updateMatrix();
    for (const m of batch) {
      m.setMatrixAt(
        m.count++,
        matrix.multiplyMatrices(transform.matrix, m.userData.local),
      );
    }
    transform.rotation.z = 0;
  }
  const tube = new T.BoxGeometry(1, 1, 1);
  const tubeLight = new T.MeshBasicMaterial({ color: new T.Color(0.046, 0.26, 0.32) });
  const jambs = new T.InstancedMesh(tube, tubeLight, 66);
  jambs.frustumCulled = false;
  jambs.count = 0;
  world.add(jambs);
  const back = [-1, 0, 1, 2, 3].map(() => {
    const o = assets.lab_backdrop.clone();
    dress(o, "lab_backdrop");
    world.add(o);
    return o;
  });
  const cells = new Map<number, State["playfield"][number]>(),
    used = new Set<number>(),
    focus = new T.Vector3();
  const bossModel = assets.boss_mantis.clone(),
    arena = assets.boss_arena_act1.clone(),
    truss = assets.fg_truss.clone();
  arena.position.set(128, 0, -72);
  arena.scale.setScalar(1.17);
  const steam = Array.from(
    { length: 12 },
    () =>
      new T.Sprite(
        new T.SpriteMaterial({
          map: glowMap,
          color: 0x95cdff,
          transparent: true,
          opacity: 0.08,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
  );
  world.add(bossModel, arena, truss, ...steam);
  const effects = labEffects(world);
  const beaconGeometry = new T.BoxGeometry(3, 3.5, 1.5);
  const beaconMaterial = new T.MeshBasicMaterial({
    color: new T.Color(8, 0.055, 0.015),
  });
  const beacons = new T.Group();
  // Two recessed warning lights per scrolling wall, sharing the mirror pass.
  const warnings = new T.InstancedMesh(beaconGeometry, beaconMaterial, back.length * 2);
  warnings.frustumCulled = false;
  warnings.layers.enable(mirrorLayer);
  warnings.count = 0;
  world.add(warnings);
  // Recessed floodlight at the head of the shaft beam, behind the tanks.
  const flood = new T.Mesh(new T.PlaneGeometry(54, 40), new T.ShaderMaterial({
    vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;
      void main(){
        vec2 q=p*vec2(.072,.145);
        float r=length(q);
        // Stepped steel hood and mounting collar above the tilted lens.
        if(r>1.21){
          float w=p.y<11.?15.-.32*p.y:p.y<14.?11.:4.;
          if(p.y<0.||abs(p.x)>w)discard;
          float lip=step(w-1.,abs(p.x))+step(10.,p.y)*step(p.y,11.);
          gl_FragColor=vec4(vec3(.028,.054,.073)*(.4+lip*1.6),1.);
          return;
        }
        float lens=1.-smoothstep(.76,.98,r);
        float fins=smoothstep(.04,.14,abs(fract(q.x*2.5)-.5));
        float ring=exp(-100.*abs(r-1.09));
        vec3 col=vec3(.023,.055,.07)*(.6+q.y*.4+ring*4.);
        col+=vec3(.27,.82,1.)*lens*fins*(6.-3.*r)*(.92+.12*cos(36.*r));
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  flood.rotation.z = -0.39;
  flood.visible = false;
  world.add(flood);
  // Reuse the shaft fixtures in the recessed bays at the cavern entrance.
  const entrance = new T.Group();
  for (const x of [48, 112, 176, 240]) {
    const lamp = flood.clone();
    lamp.visible = true;
    lamp.position.set(x, 11, -10);
    lamp.rotation.z = 0;
    lamp.scale.set(.86, .64, 1);
    entrance.add(lamp);
  }
  entrance.visible = false;
  world.add(entrance);
  for (const x of [43, 216]) {
    const beacon = new T.Mesh(beaconGeometry, beaconMaterial);
    beacon.position.set(x, -33, -6);
    beacon.layers.enable(mirrorLayer);
    beacons.add(beacon);
  }
  beacons.visible = false;
  world.add(beacons);
  function dress(group: T.Group, id: string, palette = noir) {
    group.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.material = palette.material(id, o.material);
      // Keep the narrow eye insert clear of the recess even at side view.
      if (id === "ryu" && o.material.name === "arc")
        o.scale.set(1.09, 1.16, 1.21);
    });
  }
  dress(bossModel, "boss_mantis");
  dress(arena, "boss_arena_act1");
  reflectSource(bossModel);
  trail.layers.enable(mirrorLayer);
  scene.traverse((o) => {
    if (o instanceof T.Light) o.layers.enable(mirrorLayer);
  });
  arena.traverse((o) => {
    if (o instanceof T.Mesh && o.material.name === "ember")
      o.layers.enable(mirrorLayer);
  });

  const updateBoss = mantis(world, bossModel, D);
  // Draw lethal shots after translucent slashes and sparks without changing their NES anchors.
  // Keep the original three-unit danger radius at the pivot. Local -X trails
  // the actor's facing, including in the reflected pass.
  const shotPlane = new T.PlaneGeometry(14, 8).translate(-3, 0, 0);
  const shot = new T.ShaderMaterial({
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      void main() {
        float radius = length(p);
        float body = 1. - smoothstep(2.8, 3.15, radius);
        float ring = 1. - smoothstep(.2, .72, abs(radius - 2.55));
        float tail = smoothstep(-10., -2., p.x) * (1. - smoothstep(-2., 0., p.x));
        float jet = tail * (1. - smoothstep(.05, .12 + 1.55 * tail, abs(p.y)));
        float shine = 1. - smoothstep(0., 1.45, length(p - vec2(.85, .88)));
        vec3 core = vec3(.34, .003, .012) + vec3(1.1, .055, .012) * shine;
        vec3 hot = vec3(5.8, .12, .035);
        vec3 color = mix(hot * (.24 + .46 * jet), core, body) + hot * ring;
        gl_FragColor = vec4(color, max(max(body, ring), jet * .84));
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const bolt = new T.Group();
  bolt.add(
    new T.Mesh(
      new T.IcosahedronGeometry(3, 2),
      new T.MeshStandardMaterial({
        emissive: new T.Color(4, 0.15, 0.04),
        metalness: 0.6,
      }),
    ),
  );
  assets.cave_pipe = assets.overhead_pipe.clone();
  const rockScroll = { value: new T.Vector3() };
  for (const id of ["canyon_wall", "cavern_wall", "cave_pipe"]) {
    assets[id].traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const m = (o.material = o.material.clone());
      m.color.multiplyScalar(id === "canyon_wall" ? 0.21 : 0.11);
      m.envMapIntensity = 0.09;
      m.emissiveIntensity *= 0.28;
      m.roughness = 0.87;
      if (id === "cavern_wall") {
        // Attenuate the distant relief and pick out fissures in reflected lava light.
        m.customProgramCacheKey = () => "cavern-wall-v3";
        m.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
          if (shader.fragmentShader.split("#include <opaque_fragment>").length !== 2)
            throw Error("cavern_wall.glb expected one opaque_fragment");
          shader.uniforms.rockScroll = rockScroll;
          shader.fragmentShader = canyonNoise + "\nuniform vec3 rockScroll;\n" + shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `float edge=smoothstep(0.0,115.,abs(vViewPosition.x));
 float heat=smoothstep(5.,130.,vViewPosition.y);
 float under=clamp(dot(normalize(normal),normalize(mat3(viewMatrix)*vec3(.1,-1.,.18))),0.,1.);
 outgoingLight=vec3(.048,.006,.001)*under*under+outgoingLight*vec3(.19,.13,.16)*(.58+.48*edge)+vec3(.013,.007,.022)+heat*vec3(.085,.009,.001);
 // Branching fissures on the far rock face, continuous across instances.
 vec2 rock=(vViewPosition.xy+rockScroll.xy)*vec2(.048,.038);
 float warp=field(rock*1.8)+.34*field(rock*5.)+.11*field(rock*14.);
 float crack=abs(fract(rock.x+.69*warp+1.15*field(rock*.57))-.5);
 float molten=smoothstep(.46,.81,field(rock*.87+6.)+.14*warp);
 float filament=1.-smoothstep(.021,.052,crack/(.12+molten));
 float spark=smoothstep(.8,.99,molten)*smoothstep(.39,.59,field(rock*2.+8.));
 outgoingLight+=rockScroll.z*smoothstep(-102.,-61.,vViewPosition.y)*molten*(vec3(.38,.009,.002)*exp(-crack*14.)+
   filament*(vec3(.48,.007,.002)+vec3(7.,3.8,.45)*spark));
 #include <opaque_fragment>`,
          );
        };
      }
    });
  }
  assets.boss_projectile = assets.enemy_projectile = bolt;
  const plasma = plasmaBolt();
  dress(assets.boss_night_diver, "boss_night_diver", canyonNoir);
  const landscape = canyon(world, assets, aura),
    fx = combat(world, assets.boss_night_diver, aura, plasma);
  const forestNoir = noirMaterials(rimOn, false, undefined, true);
  const forestResources = new Set<T.BufferGeometry | T.Material | T.Texture>();
  for (const id of forestModels) assets[id].traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    forestResources.add(o.geometry);
    forestResources.add(o.material);
    for (const value of Object.values(o.material))
      if (value instanceof T.Texture) forestResources.add(value);
  });
  for (const id of ["forest_backdrop", "base_backdrop", "boss_arena_act3", "boss_beetle", "beetle_bolt"])
    dress(assets[id], id, forestNoir);
  const grove = forest(world, assets, moduleAt);
  const bugs = beetles(world, assets.boss_beetle, assets.beetle_bolt, fx);
  const petals = Array.from({length: 24}, () => {
    const mesh = plasma.clone();
    mesh.scale.setScalar(.73);
    world.add(mesh);
    return mesh;
  });
  const pickupColors: Record<string, number> = {
    pickup_heal: 0x14ff88,
    pickup_energy_full: 0xff1430,
    pickup_1up: 0xffdb41,
    pickup_sword: 0x31ffef,
    pickup_invincible: 0xff9811,
    pickup_shuriken: 0x68fff4,
    pickup_fire_up: 0xff4821,
    pickup_fire_dragon: 0xff9921,
    pickup_fire_wheel: 0xff37ac,
    pickup_vacuum_wave: 0xbb65ff,
  };

  // Each strip records the vertical extent of a visible tile column.
  const columns = () => ({
    top: new Int16Array(33),
    bottom: new Int16Array(33),
  });
  const doors = columns(),
    signs = columns(),
    tanks = columns();
  const panel = document.createElement("canvas");
  panel.width = 256;
  panel.height = 96;
  const pen = panel.getContext("2d")!;
  pen.fillStyle = "#071a23";
  pen.fillRect(0, 0, 256, 96);
  pen.strokeStyle = "#66ffed";
  pen.lineWidth = 5;
  pen.strokeRect(4, 4, 248, 88);
  pen.fillStyle = "#aafff9";
  pen.font = "bold 76px Arial";
  pen.fillText("EXIT", 20, 75);
  pen.fillStyle = "#ff3247";
  pen.fillRect(211, 24, 20, 48);
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Group();
  sign.add(
    new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map, color: new T.Color(1.7, 1.7, 1.7) }),
    ),
  );
  assets.exit = sign;
  // Prime the same lights, HDR target and shader variants used by the stage.
  // In particular, the untextured plasma bolt first appears mid-combat.
  if (!perf.software) {
    const warm = new T.Group();
    warm.add(plasma);
    for (const id of forestTerrain) {
      moduleAt(id, 128, 120, 0);
      for (const mesh of batches.get(id)!)
        mesh.material = forestNoir.material(id, mesh.userData.base);
    }
    const canyonActors = new Set(["ryu", "container", "gunner", "crawler", "flyer",
      "canyon_ninja", "turret", "jet_trooper", "moving_platform", "falling_rock",
      "spike_ball", "sand_trap", "lava_geyser"]);
    for (const [id, asset] of Object.entries(assets)) {
      if (["ryu", "guard", "gunner", "crawler", "flyer", "container", "turret",
        "spike_ball", "moving_platform", "water_leaper", "forest_gunner", "spore_turret", "leaper"].includes(id)
        || id.startsWith("pickup_") || id.startsWith("ninpo_")) {
        const copy = asset.clone();
        dress(copy, id, forestNoir);
        reflectSource(copy);
        warm.add(copy);
      }
      if (
        id === "crt" ||
        id === "lab_backdrop" ||
        (id.startsWith("boss_") && id !== "boss_projectile")
      )
        continue;
      if (id in sizes && id !== "vertical") {
        moduleAt(id, 128, 120, 0);
        if (canyonTerrain.has(id))
          for (const mesh of batches.get(id)!)
            mesh.material = canyonNoir.material(id, mesh.userData.base);
        if (id === "chamber" || id === "door_airlock")
          for (const mesh of batches.get(id)!)
            mesh.material = noir.material(id, mesh.userData.base);
      } else {
        warm.add(asset);
        if (canyonActors.has(id) || id.startsWith("pickup_") || id.startsWith("ninpo_")) {
          const copy = asset.clone();
          dress(copy, id, canyonNoir);
          reflectSource(copy);
          warm.add(copy);
        }
        // Compile the actual lab variants before their first scrolling appearance.
        if (["container", "guard", "gunner", "crawler", "flyer"].includes(id) ||
            id.startsWith("pickup_") || id.startsWith("ninpo_")) {
          const copy = asset.clone();
          dress(copy, id);
          reflectSource(copy);
          warm.add(copy);
        }
      }
    }
    warm.position.x = 128;
    world.add(warm);
    cam.position.set(128, 0, D);
    const target = composer.readBuffer;
    const layerMask = cam.layers.mask, shadows = renderer.shadowMap.enabled;
    renderer.setRenderTarget(target);
    try {
      deck.primeForest();
      await renderer.compileAsync(scene, cam);
      deck.reset();
      await renderer.compileAsync(scene, cam);
      renderer.render(scene, cam);
      // The wet deck uses a separate program variant without shadow sampling.
      cam.layers.set(mirrorLayer);
      renderer.shadowMap.enabled = false;
      await renderer.compileAsync(scene, cam);
      renderer.render(scene, cam);
    } finally {
      cam.layers.mask = layerMask;
      renderer.shadowMap.enabled = shadows;
      renderer.setRenderTarget(null);
      world.remove(warm);
      warm.clear();
      for (const batch of batches.values()) for (const m of batch) m.count = 0;
    }
  }
  // A pickup can be awarded on the same frame that the casing opens.
  const remedy = assets.pickup_heal.clone();
  world.add(remedy);
  const emptyTiles: State["playfield"] = [];
  const grip = new T.Vector3();
  function resetVisuals(reason: VisualResetReason | "black") {
    debugRender.lastReset = reason;
    debugRender.mirrorPasses = 0;
    effects.reset();
    grove.update();
    bugs.update();
    for (const leaf of petals) leaf.visible = false;
    deck.reset();
    pools.forEach((model) => {
      delete model.userData.sim;
    });
    trail.visible = halo.visible = false;
    sparks.count = flash.intensity = 0;
    cam.updateProjectionMatrix();
  }
  const draw = (
    d: Debug,
    state: State | undefined,
    voxel: boolean,
    yaw: number,
    pitch: number,
    zoom: number,
    close: boolean,
    pickupAge: number,
  ) => {
    deck.reset();
    debugRender.mirrorPasses = 0;
    if (state && (blackPalette(state.debug) || playfieldBlack(state))) {
      if (debugRender.lastReset !== "black") resetVisuals("black");
      fx.update(undefined, false, 0);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0, 1);
      renderer.clear();
      debugRender.drawCalls = debugRender.triangles = 0;
      debugRender.geometries = renderer.info.memory.geometries;
      debugRender.textures = renderer.info.memory.textures;
      return 0;
    }
    const theater = state ? state.presentationMode === "theater" : !voxel,
      stage = !!state && !theater && !voxel;
    const shaft =
      stage && state?.act === 1 && state.theme === "lab"
        ? labShafts[state.stageId]
        : undefined;
    const lab = !!shaft;
    const act2 = stage && state?.act === 2;
    const act3 = stage && state?.act === 3;
    const c2 = lab || act2 || act3;
    const damRoom = act2 && state.stageId === "2-3";
    const cave = act2 && state.stageId.startsWith("2-2");
    if (debugRender.lastReset === "black") debugRender.lastReset = "resume";
    const tankLight = atmosphereAt(
      stage
        ? state!.stageId.startsWith("2-2")
          ? "cavern"
          : state!.theme
        : "theater",
      d.frame,
      stage,
      state?.worldX,
      state?.stageId,
    );
    entrance.visible = stage && state?.stageId === "4-1A" && !close;
    beacons.visible = lab && state?.isBossRoom === true && !close;
    flood.visible = stage && state?.stageId === "1-1B" && !close;
    if (flood.visible && shaft)
      flood.position.set(128 + (shaft.x - 128 + 63) * (1 + 19 / D), 64, -19);
    caveHeat.value = cave;
    rimOn.value = debugRender.rimEnabled;
    scene.environmentIntensity = act3 ? .22 : lab ? 0.21 : act2 ? (cave ? 0.24 : 0.2) : 0.55;
    hemi.intensity = act3 ? .23 : lab ? 0.24 : act2 ? 0.22 : 0.42;
    key.intensity = act3 ? 1.51 : lab ? 1.34 : act2 ? (damRoom ? 1.62 : 1.46) : 2.6;
    rim.intensity = act3 ? 1.82 : lab ? 2.75 : act2 ? (cave ? 2.1 : 2.85) : 4;
    renderer.toneMappingExposure = act3 ? .87 : lab ? 0.87 : act2 ? (cave ? 0.84 : 0.88) : 1;
    bloom.threshold = c2 ? 0.9 : 0.83;
    bloom.strength = act3 ? (state.stageId === "3-1A" ? .135 : state.isBossRoom ? .21 : .165) : lab ? 0.235 : act2 ? (cave ? 0.18 : 0.215) : 0.46;
    bloom.radius = c2 ? 0.14 : 0.35;
    trail.geometry = c2 ? crescent : arc;
    blackBackdrop = !theater && !stage;
    background.setHex(blackBackdrop ? 0 : lab ? 0x06111b : 0x080e1d);
    crt.visible = theater;
    world.visible = !theater;
    if (theater) { bugs.update(); grove.update(); }
    tex.needsUpdate = theater;
    const hero = state?.hero,
      boss = state?.boss,
      target = document
        .querySelector<HTMLSelectElement>("#portrait")!
        .value.startsWith("1-")
        ? boss
        : hero;
    const portrait =
      stage &&
      close &&
      !!target &&
      !!document.querySelector<HTMLSelectElement>("#portrait")!.value;
    // Leave the top 42 pixels clear for the HUD, including the raised blade and wings.
    if (portrait && target === boss)
      focus.set(target.x, 120 - target.y + (act3 ? 0 : state?.act === 2 ? 12 : 31), 0);
    else if (portrait && hero?.action === "slash")
      focus.set(
        hero.x + 10 * hero.facing * Math.cos(yaw),
        120 - hero.y + 14,
        0,
      );
    else if (close && target) focus.set(target.x, 120 - target.y + 2, 0);
    else focus.set(theater ? 0 : 128, 0, 0);
    cam.position
      .setFromSphericalCoords(D, Math.PI / 2 - pitch, portrait ? 0 : yaw)
      .add(focus);
    cam.lookAt(focus);
    cam.zoom = close && !target ? 1 : zoom;
    cam.updateProjectionMatrix();
    key.target.position.copy(focus);
    key.target.updateMatrixWorld();
    key.position.set(-90, 170, 160).add(focus);
    const forestSurfaces = act3 && !portrait ? state.surfaces : undefined;
    let petal = 0;
    for (const leaf of petals) leaf.visible = false;
    if (!theater) {
      if (voxel) pixels ??= voxelPool();
      if (pixels) {
        pixels.visible = voxel;
        pixels.count = 0;
      }
      const frame = d.frame;
      arena.visible =
        !portrait && stage && !!state?.isBossRoom && state.act === 1;
      landscape(act2 && !portrait ? state : undefined, tankLight);
      fx.update(
        act2 && (!portrait || target === boss) ? state : undefined,
        portrait,
        yaw,
      );
      bugs.update(act3 && (!portrait || target === boss) ? state : undefined, portrait, yaw);
      if (cave && state.stageId === "2-2C" && !portrait) {
        for (const s of state.surfaces ?? []) {
          if (s.layer !== "dry_platform") continue;
          for (let i = 0; i < Math.ceil((s.x1 - s.x0 + 1) / 9); i++) {
            const t = ((frame + i * 47 + s.y) % 127) / 127;
            fx.dot(s.x0 + (s.x1 - s.x0) * ((i * .618 + .27) % 1) + 2 * Math.sin(i + 5*t),
              s.y + 14 - t * 36, 4, .42 * Math.sin(t * Math.PI), 0xff6921, 3);
          }
        }
      }
      updateBoss(
        state?.act === 1 ? state : undefined,
        portrait,
        stage && state?.act === 1 && (!portrait || target === boss),
        yaw,
      );
      truss.visible = stage && !close && !act3 && state?.theme !== "canyon";
      truss.position.set(
        317 - (((((state?.worldX ?? 0) * 1.2) % 380) + 380) % 380),
        -104,
        54,
      );
      steam.forEach((o, i) => {
        o.visible = !portrait && stage && state?.theme === "lab";
        const a = (frame + i * 13) % 140;
        o.position.set(55 + 12 * Math.sin(i + a * 0.02), -110 + a * 0.62, 38);
        o.scale.setScalar(12 + a * 0.28);
        o.material.opacity = 0.09 * (1 - a / 140);
      });

      remedy.visible = false;
      flash.intensity = 0;
      sparks.count = 0;
      halo.visible = trail.visible = false;
      lamps.forEach((l) => (l.intensity = 0));
      pools.forEach((o) => (o.visible = false));
      batches.forEach((b) => b.forEach((m) => (m.count = 0)));
      grove.update(act3 && !portrait ? state : undefined, forestSurfaces);
      const scroll = state?.scrollX ?? 0;
      back.forEach((o, i) => {
        o.visible = stage && !arena.visible && !act3 && state?.theme !== "canyon";
        o.scale.setScalar(1.26);
        o.position.set(
          (i - 1) * 161 - (((state?.worldX ?? scroll) * 0.36) % 161),
          -18,
          -122,
        );
      });
      const tiles = portrait || act3 ? emptyTiles : (state?.playfield ?? grid(d, false));
      cells.clear();
      used.clear();
      for (const c of [doors, signs, tanks]) {
        c.top.fill(256);
        c.bottom.fill(0);
      }
      const origin = tiles[0]?.x ?? 0;
      jambs.count = 0;
      warnings.count = 0;
      if (lab && !portrait && !arena.visible) {
        for (const wall of back) {
          for (let side = -1; side <= 1; side += 2) {
            const x = wall.position.x + (side < 0 ? -2 : 61) * wall.scale.x;
            const y = wall.position.y + side * 65;
            const z = wall.position.z + 8 * wall.scale.z;
            matrix.makeTranslation(x, y, z);
            warnings.setMatrixAt(warnings.count++, matrix);
          }
        }
        warnings.instanceMatrix.needsUpdate = true;
      }
      for (const t of tiles) {
        cells.set(t.y * 512 + t.x, t);
        if (t.semantic !== "door" && t.semantic !== "specimen") continue;
        const id = t.tile & 255;
        const c =
          t.semantic === "specimen"
            ? tanks
            : id === 0xac || id === 0xb1
              ? signs
              : doors;
        const i = (t.x - origin) >> 3;
        c.top[i] = Math.min(c.top[i], t.y);
        c.bottom[i] = Math.max(c.bottom[i], t.y + 8);
      }
      function place(c: typeof doors, gap: number) {
        for (let i = 0; i < 33; i++) {
          if (!c.bottom[i]) continue;
          const first = i;
          let top = c.top[i],
            bottom = c.bottom[i];
          // Airlock jambs can be separated from the central seam by two blank tiles.
          for (let j = i + 1; j < 33 && j <= i + gap + 1; j++) {
            if (!c.bottom[j] || c.top[j] > bottom || c.bottom[j] < top)
              continue;
            top = Math.min(top, c.top[j]);
            bottom = Math.max(bottom, c.bottom[j]);
            i = j;
          }
          const x = origin + 4 * (first + i + 1),
            y = (top + bottom) / 2;
          const z =
            c === doors ? -12 : c === signs ? -4 : arena.visible ? -19 : -12;
          // Project each recessed pivot back onto its NES pixel center.
          const k = 1 - z / D,
            cx = 128 + (x - 128) * k,
            cy = 120 + (y - 120) * k;
          if (c === doors) {
            moduleAt("door_airlock", cx, cy, z, k, k);
            // Keep the airlock guides tied to the visible jambs during room handoff.
            if (lab && !portrait) {
              const start = Math.max(48, y - 30);
              const end = Math.min(238, y + 30);
              for (let side = -1; side <= 1; side += 2) {
                transform.position.set(x + side * 22, 120 - (start + end) / 2, -2);
                transform.scale.set(0.68, end - start, 0.55);
                transform.updateMatrix();
                jambs.setMatrixAt(jambs.count++, transform.matrix);
              }
              jambs.instanceMatrix.needsUpdate = true;
            }
          }
          else if (c === signs) moduleAt("exit", cx, cy, z, 25 * k, 9 * k);
          else {
            // Glass is blended. Cull lamps behind the projected tank silhouette.
            for (let j = warnings.count - 1; j >= 0; j--) {
              warnings.getMatrixAt(j, matrix);
              const e = matrix.elements, eye = cam.position;
              const t = (z - eye.z) / (e[14] - eye.z);
              const dx = eye.x + (e[12] - eye.x) * t - cx;
              const dy = eye.y + (e[13] - eye.y) * t - (120 - cy + 5 * k);
              if (Math.abs(dx) > 31 * k || Math.abs(dy) > 37 * k) continue;
              warnings.getMatrixAt(--warnings.count, matrix);
              warnings.setMatrixAt(j, matrix);
            }
            moduleAt(
              "chamber",
              cx,
              arena.visible ? cy : cy - 5 * k,
              z,
              (arena.visible ? 5.8 : 7.5) * k,
              (arena.visible ? 8 : 8.5) * k,
            );
            tankLight.position.set(x, 120 - y, 7);
          }
        }
      }
      if (stage) {
        place(doors, 2);
        place(signs, 0);
        place(tanks, 0);
      }
      if (act2 && !portrait) {
        const desert = state.stageId === "2-1",
          dam = state.stageId === "2-3";
        // Continue each wall through blank pixels behind the playfield, with
        // staggered courses and a slower scroll on the far face.
        if (!dam) {
          const px = (state.worldX * 0.23) % 64,
            py = desert ? 0 : (state.scrollY * 0.27) % 74;
          rockScroll.value.set(-state.worldX * .23, -state.scrollY * .27, state.stageId === "2-2C" ? .055 : .9);
          for (let row = -1; row < 4; row++) {
            for (let col = -1; col < 7; col++) {
              const x = col * 64 - px + (row % 2) * 21;
              const y = desert
                ? 192 + row * 64 + 8 * Math.sin(col * 7)
                : row * 74 + 67 - py;
              if (desert && row < 0) continue;
              moduleAt(
                desert ? "canyon_wall" : "cavern_wall",
                x,
                y,
                -92 + 9 * Math.sin(col + row * 3),
                2.1,
                desert ? 2.5 : 2.48,
              );
            }
          }
        }
      }
      function family(t: (typeof tiles)[number]) {
        const id = t.tile & 255;
        if (act2) {
          const desert = state?.stageId === "2-1",
            dam = state?.stageId === "2-3";
          switch (t.semantic) {
            case "rock":
              return desert
                ? "desert_floor"
                : dam
                  ? "canyon_floor"
                  : "cavern_floor";
            case "wall":
              // P2/P3 wall tiles describe sparse shading, not isolated blocks.
              return;
            case "steel":
              return "dam_bridge";
            case "pipe":
              return !dam && t.palette === 3 ? "cave_pipe" : undefined;
            case "spikes":
            case "lava":
            case "conveyor":
              return t.semantic;
            default:
              return;
          }
        }
        switch (t.semantic) {
          case "door":
            return;
          case "rock":
            return "floor_deck";
          case "steel":
            return "steel_girder";
          case "wall":
            return "wall_block";
          case "chamber":
            return;
          case "unknown":
            if (state?.theme === "canyon")
              return t.palette === 3 &&
                ((id >= 0x50 && id <= 0x5f) ||
                  (state.stageId === "2-1" &&
                    id >= 0xbd &&
                    id !== 0xbe &&
                    id <= 0xcb))
                ? "floor_deck"
                : undefined;
            return "wall_block";
          case "pipe":
            if (t.palette === 1)
              return id === 0xbe
                ? "bracket"
                : [0xc1, 0xc3, 0xc4, 0xc6].includes(id)
                  ? "overhead_pipe"
                  : "vertical";
            if ([0xd9, 0xa0, 0xdb, 0xa2].includes(id)) return "valve";
            return [0xc1, 0xc3, 0xc4, 0xc6].includes(id)
              ? "copper_pipe"
              : "vertical";
        }
      }
      let maskedLava = false;
      for (const t of tiles) {
        const { x, y } = t;
        if (t.clipTop < (state?.splitY ?? 0)) continue;
        if (stage) {
          if (t.semantic === "sky" || t.semantic === "lab") continue;
          const id = y * 512 + x,
            kind = family(t);
          if (
            kind === "lava" &&
            state?.stageId === "2-2C" &&
            t.clipTop >= 208 &&
            d.lines[t.clipTop]?.scrollY === 434
          ) {
            // Raster order gives the first visible scanline, even on a split
            // tile. The sprite mask continues below the last animated CHR row.
            if (!maskedLava) {
              const h = 240 - t.clipTop;
              moduleAt("lavaMask", 128, t.clipTop + h / 2, 0, 32, h / 8);
              landscape.glow.visible = true;
              landscape.glow.position.y = 120 - t.clipTop + 8;
              maskedLava = true;
            }
            continue;
          }
          if (kind === "lava" || kind === "conveyor") {
            moduleAt(
              kind,
              x + 4,
              (t.clipTop + t.clipBottom) / 2,
              0,
              1,
              (t.clipBottom - t.clipTop) / 8,
            );
            if (
              kind === "conveyor" &&
              cells.get(id - 4096)?.semantic !== "conveyor"
            )
              fx.dot(
                x + (frame % 8),
                t.clipTop - ((frame + x * 3) % 9),
                3,
                0.46,
                0xffce74,
              );
            continue;
          }
          if (used.has(id)) continue;
          if (kind) {
            // Merge only complete rectangles of the same material. Width is anchored to the displayed tile, including the clipped left column.
            const matches = (i: number) => {
              const c = cells.get(i);
              return c && !used.has(i) && family(c) === kind;
            };
            const [mw, mh, z] = sizes[kind];
            let w = 8,
              h = 8;
            const limit =
              kind === "floor_deck"
                ? 32 - ((x + scroll) & 31)
                : kind === "steel_girder"
                  ? 16 - ((x + scroll) & 15)
                  : kind === "wall_block" &&
                      ((x + scroll + ((y >> 3) & 1) * 8) & 15) !== 0
                    ? 8
                    : mw;
            while (w < limit && matches(id + w)) w += 8;
            rows: while (h < mh) {
              for (let dx = 0; dx < w; dx += 8)
                if (!matches(id + h * 512 + dx)) break rows;
              h += 8;
            }
            for (let dy = 0; dy < h; dy += 8)
              for (let dx = 0; dx < w; dx += 8) used.add(id + dy * 512 + dx);
            const cx = x + w / 2,
              cy = y + h / 2;
            if (act2) {
              const top = t.clipTop,
                bottom = cells.get(id + (h - 8) * 512)!.clipBottom,
                height = bottom - top;
              if (kind === "spikes") {
                // D1-D9 and DC-DF are descending stalactites. Other spike banks grow from the floor.
                const down = (t.tile & 255) >= 0xd1 && (t.tile & 255) <= 0xdf;
                moduleAt(
                  kind,
                  cx,
                  down ? top : bottom,
                  0,
                  w / 16,
                  height / 16,
                  down ? Math.PI : 0,
                );
              } else if (kind === "cave_pipe")
                moduleAt(
                  kind,
                  cx,
                  (top + bottom) / 2,
                  z,
                  height / 32,
                  w / 12,
                  Math.PI / 2,
                );
              else if (kind.endsWith("_wall"))
                moduleAt(kind, cx, (top + bottom) / 2, z, w / 32, height / 32);
              else if (kind === "overhead_pipe")
                moduleAt(kind, cx, top + 2, -24, w / 32, height / 8);
              else moduleAt(kind, cx, top, 0, w / 32, height / 30);
            } else if (kind === "floor_deck") {
              moduleAt(kind, cx, y, z, w / 32, h / 31);
            } else if (kind === "vertical")
              moduleAt(
                "copper_pipe",
                cx,
                cy,
                z,
                h / 32,
                Math.min(1, w / 8),
                Math.PI / 2,
              );
            else if (kind === "steel_girder")
              moduleAt(kind, cx, cy, z, w / 32, h / 32);
            else
              moduleAt(
                kind,
                cx,
                kind === "overhead_pipe" ? y + 2 : cy,
                z,
                w / mw,
                h / mh,
              );
            continue;
          }
        }
        if (stage) continue;
        const data = d.sampleTile(t.tile, t.clipTop);
        for (let row = t.clipTop; row < t.clipBottom; row++) {
          for (let i = 0, j; i < 8; i = j) {
            const start = (row - y) * 8,
              p = data[start + i];
            for (j = i + 1; j < 8 && data[start + j] === p; j++);
            if (p || !stage || t.semantic === "unknown")
              relief(d, row, x + i, j - i, p ? t.palette * 4 + p : 0, -10);
          }
        }
      }
      let lamp = 0;
      const sprites = voxel ? d.oam : [];
      if (stage && state && hero)
        for (const a of [hero, ...state.entities]) {
          if (act3) {
            if (a.kind === "boss_beetle" || a.kind === "boss_projectile" ||
              (state.isBossRoom && a.kind === "explosion")) continue;
            if (a.kind === "enemy_projectile" && a.typeId === 0x9b) {
              if (!portrait) for (const i of a.oamIndices) {
                const o = d.oam[i], leaf = petals[petal++];
                leaf.visible = true;
                leaf.position.set(o.x + 4, 120 - o.y - o.height/2, 0);
                leaf.rotation.z = frame*.21 + petal*2.094;
              }
              continue;
            }
          }
          if (
            act2 &&
            (a.kind === "boss_night_diver" ||
              a.kind === "boss_projectile" ||
              (a.kind === "explosion" && state.isBossRoom))
          )
            continue;
          if ((act2 || act3) && a.kind === "explosion" && !portrait)
            fx.burst(a.x, a.y, frame, 14);
          if (
            a !== hero &&
            (a.kind === "boss_mantis" || a.kind === "explosion")
          )
            continue;
          const hidden =
            a !== hero &&
            !act2 &&
            !a.oamIndices.length &&
            !["flyer", "gunner", "boss_projectile"].includes(a.kind);
          const pickup = a.kind.startsWith("pickup_"),
            fire = a.kind.startsWith("ninpo_fire"),
            ninja = act2 && a.kind === "guard";
          const name = act3 ? forestModel(a === hero ? "hero" : a.kind) : ninja
            ? "canyon_ninja"
            : act2 && a.kind === "flyer" && state.stageId === "2-1"
              ? "jet_trooper"
              : sharedPickups.has(a.kind) && !assets[a.kind]
                ? "pickup_ninpo"
                : a.kind === "ninpo_fire_up"
                  ? "ninpo_fire_dragon"
                  : a === hero
                    ? "ryu"
                    : (a.kind === "projectile"
                        ? "ninpo_" +
                          (hero.ninpoType === "fire_up"
                            ? "fire_dragon"
                            : hero.ninpoType)
                        : a.kind
                      )
                        .replace("vacuum_wave", "vacuum")
                        .replace("invincible_wheel", "fire_wheel");
          const mapped = act3 ? assets[name] : assets[name] ?? assets["ninpo_" + name];
          if (!mapped && state.presentationMode === "stage3d") {
            const key = [state.stageId, a.slot, a.kind, a.typeId, name].join(
              "/",
            );
            if (!unknown.has(key) || (!hidden && !substituted.has(key))) {
              const detail = JSON.stringify({
                kind: a.kind,
                typeId: a.typeId,
                stageId: state.stageId,
                frame: state.frame,
                slot: a.slot,
              });
              if (!unknown.has(key)) {
                unknown.add(key);
                report({
                  category: "unrecognizedRequiredEntities",
                  id: name,
                  detail,
                });
              }
              if (!hidden && !act3) {
                substituted.add(key);
                report({
                  category: "placeholderReplacements",
                  id: name,
                  detail: "pickup_orb fallback " + detail,
                });
              }
            }
          }
          if (hidden || (act3 && !mapped)) continue;
          const asset = mapped ?? assets.pickup_orb;
          const danger =
            c2 && (name === "boss_projectile" || name === "enemy_projectile");
          const id =
            (act3 ? "forest:" : lab ? "lab:" : act2 ? "canyon:" : "") +
            name +
            a.slot +
            a.kind +
            (a.kind === "container" ? state.stageId : "");
          let model = pools.get(id);
          if (!model) {
            model = asset.clone();
            if (danger) {
              model.renderOrder = 100;
              model.traverse((o) => {
                if (o instanceof T.Mesh) {
                  o.geometry = act2 || act3 ? plasma.geometry : shotPlane;
                  o.material = act2 || act3 ? plasma.material : shot;
                  o.renderOrder = 100;
                }
              });
            }
            if (c2 && !danger) {
              dress(model, name, act3 ? forestNoir : act2 ? canyonNoir : noir);
              reflectSource(model);
            }
            if (
              name === "boss_projectile" ||
              name === "enemy_projectile" ||
              name.startsWith("ninpo_")
            )
              reflectSource(model);
            if (pickup || name.startsWith("ninpo_")) {
              const color = pickup
                ? (pickupColors[a.kind] ?? 0x348aff)
                : fire
                  ? 0xff5611
                  : name === "ninpo_vacuum"
                    ? 0xa455ff
                    : 0x20faff;
              const mat = aura.clone();
              mat.color.setHex(color).multiplyScalar(2);
              const glow = new T.Sprite(mat);
              glow.scale.setScalar(32);
              model.add(glow);
              const ring = new T.Mesh(
                new T.RingGeometry(8, 8.38, 48),
                new T.MeshBasicMaterial({
                  color: mat.color,
                  side: T.DoubleSide,
                  transparent: true,
                  opacity: 0.75,
                  depthWrite: false,
                }),
              );
              ring.name = "orbit";
              model.add(ring);
              if (a.kind === "pickup_energy_full")
                model.traverse((o) => {
                  if (o instanceof T.Mesh && o.material.name === "spirit") {
                    const m = (o.material = o.material.clone());
                    m.color.setHex(color);
                    m.emissive.setHex(color);
                  }
                });
            }
            if (a.kind === "turret") {
              const sprite = new T.Sprite(aura.clone());
              sprite.name = "flash";
              sprite.material.color.setRGB(5, 1, 0.15);
              model.getObjectByName("muzzle")!.add(sprite);
            }
            if (a === hero) blades(model, hero.swordLevel === 2);
            if (a === hero || a.kind === "guard") {
              const contact = new T.Sprite(contactMaterial);

              contact.scale.set(34, 4.6, 1);
              let anchor = model.getObjectByName("contactShadow");
              if (!anchor) {
                anchor = new T.Group();
                anchor.name = "contactShadow";
                anchor.position.set(0, -18.2, 5.8);
                model.add(anchor);
              }
              anchor.add(contact);
            }
            if (a.kind === "container") {
              const mist = new T.Sprite(aura.clone());
              if (act2)
                mist.material.color.setHex(
                  state.stageId === "2-1" ? 0xffac38 : 0x34ecff,
                );
              const span = act2 ? 19 : 36;
              mist.scale.set(span, span, 1);
              model.add(mist);
            }
            world.add(model);
            pools.set(id, model);
          }
          model.visible = !portrait || a === target;
          if (a === hero) model.rotation.y = portrait ? -yaw : 0;
          pose(model, a, state, act3 ? state.playfield : tiles, c2 ? effects.drag : undefined);
          // NES flyers draw over the bridge. Preserve the projected sprite pivot.
          if (lab && a.kind === "flyer" && !portrait) {
            const scale = 1 - 16 / D;
            model.position.set(128 + (a.x - 128) * scale, (120 - a.y) * scale, 16);
            model.scale.multiplyScalar(scale);
          }
          if (danger) model.rotation.z = 0;
          if (portrait) continue;
          const joint = (id: string) => model!.getObjectByName(id)!;
          if (pickup || name.startsWith("ninpo_")) {
            const orbit = joint("orbit");
            if (pickup) {
              model.position.y += Math.sin(frame * 0.11) * 1.3;
              model.rotation.y = frame * 0.052;
              orbit.rotation.y = -model.rotation.y;
            } else {
              const angle = a.kind === "ninpo_fire_up" ? 1 : -1;
              model.rotation.z =
                fire && name !== "ninpo_fire_wheel"
                  ? angle * 0.87
                  : name === "ninpo_vacuum"
                    ? 0
                    : frame * 0.51;
              orbit.rotation.x = 0.7;
              for (let i = 1; i <= 9; i++)
                fx.dot(
                  a.x - i * 1.35 * a.facing,
                  a.y + (fire ? angle * i : Math.sin(i + frame * 0.26)),
                  4,
                  1.9 - i * 0.18,
                  fire
                    ? 0xff6309
                    : name === "ninpo_vacuum"
                      ? 0xbb58ff
                      : 0x38eeff,
                );
            }
          }
          if (act3 && name === "water_leaper") {
            joint("fin").rotation.z = .32 * Math.sin(frame * .23);
            joint("jaw").rotation.z = -.18 + .15 * Math.cos(frame * .31);
          }
          if (act3 && name === "leaper")
            joint("legs").rotation.z = a.typeId === 0x4f ? -.64 : .12;
          if (act3 && name === "spore_turret") {
            model.rotation.z = 0;
            joint("bulb").scale.y = 1 + .07 * Math.sin(frame * .19);
          }
          if (act3 && name === "moving_platform") {
            const top = forestSurfaces?.find(s => s.id === "platform:" + a.slot);
            if (top) {
              model.position.set((top.x0 + top.x1 + 1)/2, 120 - top.y, 0);
              model.scale.x = (top.x1 - top.x0 + 1)/32;
              model.rotation.z = 0;
            }
          }
          if (act2 || act3) {
            if (name === "jet_trooper") {
              model.scale.y = 0.8;
              for (const side of ["L", "R"]) {
                joint("leg" + side).rotation.z = side === "L" ? 0.6 : -0.35;
                joint("shin" + side).rotation.z = -0.63;
                joint("arm" + side).rotation.z = 0.58;
              }
              fx.dot(a.x - 5 * a.facing, a.y + 4, 1, 1.8, 0x38eaff, 3);
            }
            if (name === "sand_trap") {
              const bite = 0.34 * Math.sin(frame * 0.26);
              joint("jawL").rotation.z = bite;
              joint("jawR").rotation.z = -bite;
            }
            if (name === "spike_ball")
              joint("wheel").rotation.z = -frame * 0.18;
            if (name === "lava_geyser") {
              joint("swirl").rotation.y = frame * 0.23;
              for (let i = 0; i < 19; i++)
                fx.dot(
                  a.x + 8 * Math.sin(i * 78 + frame * 0.08),
                  a.y - ((frame + i * 7) % 27),
                  6,
                  0.68,
                  0xff7209,
                  4,
                );
            }
            if (name === "turret") {
              model.scale.x = 1;
              model.rotation.z = 0;
              model.position.y -= 8;
              const dx = hero.x - a.x;
              joint("yaw").rotation.y = dx < 0 ? Math.PI : 0;
              joint("barrel").rotation.z = Math.atan2(
                a.y - hero.y,
                Math.abs(dx),
              );
              joint("flash").scale.setScalar(
                state.entities.some(
                  (e) =>
                    e.kind === "enemy_projectile" &&
                    Math.hypot(e.x - a.x, e.y - a.y) < 24,
                )
                  ? 24
                  : 0,
              );
            }
          }
          if ((fire || name === "lava_geyser") && lamp < 4) {
            const l = lamps[lamp++];
            l.color.setHex(0xff4711);
            l.position.set(a.x, 120 - a.y, 9);
            l.intensity = 1200;
          }
          if (a.kind === "container" && lamp < 4) {
            const l = lamps[lamp++];
            l.color.setHex(
              act2 ? (state.stageId === "2-1" ? 0xffac38 : 0x34ecff) : 0xff246f,
            );
            l.position.copy(model.position);
            l.position.z += 8;
            l.intensity = 210 + 90 * Math.sin(d.frame * 0.22);
          }
          if (
            !model.userData.placeholder &&
            a === hero &&
            hero.action === "slash"
          ) {
            trail.visible = true;
            trail.children.forEach((m, i) => {
              const theta = -0.2 + ((i * 13 + d.frame) % 38) * 0.035,
                r = 27 + ((i * 7 + d.frame) % 10);
              m.position.set(r * Math.cos(theta), r * Math.sin(theta), 0.2);
              m.rotation.z = theta + 1.5;
            });
            model.getObjectByName("swordPivot")!.getWorldPosition(grip);
            const sf = Math.max(0, Math.min(3, hero.slashFrame));
            const arcY =
              hero.typeId === 0x0f ||
              [0x12, 0x13, 0x14, 0x15].includes(hero.typeId)
                ? grip.y
                : 121 - a.y;
            trail.position.set(a.x + 5 * a.facing, arcY, 14);
            const size = hero.swordLevel === 2 ? 1.4263 : 1;
            trail.scale.set(a.facing * size, size, 1);
            bladeGlow.color.setRGB(size > 1 ? 2 : 1, 1.65, 2.45);
            if (c2) {
              bladeGlow.color.setRGB(2.45, 3.6, 4.4);
              // Reduce glare when a high slash reaches the HUD.
              if (!state.isBossRoom)
                bladeGlow.color.multiplyScalar(1 - 0.61 * T.MathUtils.smoothstep(arcY + size * 27, 73, 88));
            }
            trail.rotation.z = a.facing * (3 - sf) * 0.19;
            flash.position.set(a.x + 22 * a.facing, arcY, 17);
            flash.color.setHex(0x47dcff);
            flash.intensity = 720;
          }
        }
      for (const s of sprites) {
        if (!s.visible || s.y < (state?.splitY ?? 0)) continue;
        sampleSprite(d, s).forEach((p, i) => {
          const y = s.y + (i >> 3);
          if (p >= 0 && y < 240)
            relief(d, y, s.x + (i & 7), 1, p, 16 - s.index * 0.025);
        });
      }
      if (pixels && voxel) pixels.instanceMatrix.needsUpdate = true;
      if (pixels?.instanceColor) pixels.instanceColor.needsUpdate = true;
      if (!act3 && !lab && !portrait && state && hero && boss?.hp !== 0) {
        const event = state.events.find(
          (e) => e.type !== "slash" && e.type !== "jump",
        );
        const heal = state.events.some(
          (e) => e.type === "pickup" && "kind" in e && e.kind === "pickup_heal",
        );
        for (const event of state.events) {
          if (act2 && event.type === "break") {
            const at =
              state.entities.find((a) => a.slot === event.slot) ?? hero;
            fx.burst(at.x, at.y, frame, 11);
          }
        }
        if (heal) {
          remedy.visible = true;
          remedy.position.set(hero.x, 120 - hero.y + 23, 6);
          for (let i = 0; i < 26; i++)
            fx.dot(
              hero.x + Math.sin(i * 2.4) * 12,
              hero.y - i,
              9,
              0.84,
              0x21ff73,
              3,
            );
        }
        const blast = state.entities.find((e) => e.kind === "explosion");

        if (
          boss?.hitFlash ||
          event ||
          blast ||
          hero.action === "hurt" ||
          pickupAge < 10
        ) {
          const target =
            boss?.hitFlash && act2
              ? boss
              : boss?.hitFlash
                ? { x: bossModel.position.x, y: 120 - bossModel.position.y }
                : event
                  ? !act2 && event.x != null && event.y != null
                    ? { x: event.x, y: event.y }
                    : (state.entities.find((a) => a.slot === event.slot) ??
                      hero)
                  : (blast ?? hero);
          const pickup = pickupAge < 10,
            hurt = event?.type === "hurt" || hero.action === "hurt";
          flash.color.setHex(hurt ? 0xff1329 : pickup ? 0x32ffd1 : 0xff7824);
          flash.intensity = 1100;
          flash.position.set(target.x, 120 - target.y, 18);
          halo.visible = pickup;
          halo.position.copy(flash.position);
          halo.scale.setScalar(0.8 + pickupAge * 0.16);
          halo.material.opacity = 1 - pickupAge / 10;
          // Act 2 uses the frame-indexed impact pool, including the diver's hit flash.
          if (!act2) for (let i = 0; i < 32; i++) {
            const t = i * 2.4,
              r = 4 + ((i * 7 + d.frame * 2) % 16);
            transform.position.set(
              target.x + r * Math.cos(t),
              120 - target.y + r * Math.sin(t),
              20,
            );
            transform.scale.set(1 + (i % 4), 0.42, 0.42);
            transform.rotation.z = t;
            transform.updateMatrix();
            sparks.setMatrixAt(sparks.count++, transform.matrix);
          }
          transform.rotation.z = 0;
          sparks.instanceMatrix.needsUpdate = true;
        }
      }
    }
    if (stage)
      for (const [id, batch] of batches)
        for (const mesh of batch) {
          if (mesh.count && act3 && forestTerrain.has(id))
            mesh.material = forestNoir.material(id, mesh.userData.base);
          else if (mesh.count && id in sizes)
            mesh.material = lab
              ? noir.material(id, mesh.userData.base)
              : act2 && canyonTerrain.has(id)
                ? canyonNoir.material(id, mesh.userData.base)
                : mesh.userData.base;
          mesh.visible = mesh.count > 0;
          if (mesh.count) {
            if (lab && id === "chamber" &&
                mesh.material instanceof T.MeshStandardMaterial && mesh.material.name === "serum")
              mesh.material.emissiveIntensity = arena.visible ? 0.43 : 0.55;
            mesh.instanceMatrix.clearUpdateRanges();
            mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
            mesh.instanceMatrix.needsUpdate = true;
          }
        }
    effects.update(
      d.frame, portrait ? undefined : shaft, beacons.visible, cam, flash, (act2 || act3) && !portrait,
    );
    const start = performance.now();
    bloom.enabled = debugRender.bloomEnabled;
    rim.visible = debugRender.rimEnabled;
    reflection.visible = debugRender.reflectionEnabled;
    renderer.info.reset();
    if (shaft && !portrait && state)
      debugRender.mirrorPasses = deck.render(
        cam, d.frame, shaft, debugRender.reflectionEnabled, state.surfaces,
      );
    if (damRoom && !portrait)
      debugRender.mirrorPasses = deck.render(
        cam, d.frame, moonShaft, debugRender.reflectionEnabled, state.surfaces, true,
      );
    if (act3 && state.stageId === "3-3A" && !portrait)
      debugRender.mirrorPasses = deck.render(
        cam, d.frame, grove.shaft, debugRender.reflectionEnabled, forestSurfaces, false, true,
      );
    composer.render();
    const { render, memory } = renderer.info;
    debugRender.drawCalls = render.calls;
    debugRender.triangles = render.triangles;
    debugRender.geometries = memory.geometries;
    debugRender.textures = memory.textures;
    return performance.now() - start;
  };
  return Object.assign(draw, {
    resetVisuals,
    observe: effects.observe,
    dispose() {
      effects.dispose();
      deck.dispose();
      noir.dispose();
      canyonNoir.dispose();
      forestNoir.dispose();
      grove.dispose();
      bugs.dispose();
      forestResources.forEach(resource => resource.dispose());
      for (const id of forestTerrain) for (const mesh of batches.get(id) ?? []) mesh.dispose();
      landscape.dispose();
      plasma.geometry.dispose();
      plasma.material.dispose();
      beaconGeometry.dispose();
      warnings.dispose();
      flood.geometry.dispose();
      flood.material.dispose();
      tube.dispose();
      jambs.dispose();
      tubeLight.dispose();
      beaconMaterial.dispose();
      shotPlane.dispose();
      shot.dispose();
      crescent.dispose();
      arc.dispose();
      composer.passes.forEach((p) => p.dispose());
      composer.dispose();
      renderer.dispose();
    },
  });
}
