import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";
import { mantis } from "./mantis";
import { pose, blades } from "./pose";
import { atmosphere } from "./themes";
import { resource } from "../ui/resources";
declare const __MODELS__: { id: string }[];
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  sampleSprite,
  type RemasterFrameState as State,
  type EmulatorDebugSnapshot as Debug,
} from "../shared";
import { grid } from "../emulator/ng3";

const sizes: Record<string, number[]> = {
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
      samples: perf.software ? 0 : 4,
      type: T.HalfFloatType,
    }),
  );
  composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(384, 360), 0.46, 0.35, 0.83);
  // EffectComposer.addPass resets a pass to the full target dimensions.
  composer.addPass(bloom);
  bloom.setSize(384, 360);
  composer.addPass(new OutputPass());
  if (perf.software) {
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
  scene.add(key, rim, new T.HemisphereLight(0x3a5d8a, 0x2a1a18, 0.42));
  const atmosphereAt = atmosphere(scene, key, rim);
  const loader = new GLTFLoader(),
    assets: Record<string, T.Group> = {};
  const loadModel = async (name: string) => {
    const g = (
      await loader.parseAsync(
        await (await resource("/assets/models/" + name + ".glb")).arrayBuffer(),
        "",
      )
    ).scene;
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
  await Promise.all(
    __MODELS__.map((m) =>
      loadModel(m.id).catch(() => (assets[m.id] = placeholder())),
    ),
  );
  for (const id of [
    ...Object.keys(sizes),
    "ryu",
    "crt",
    "lab_backdrop",
    "specimen",
    "fg_truss",
    "boss_mantis",
    "boss_arena_act1",
    "pickup_orb",
    "door_airlock",
  ])
    assets[id] ??= placeholder();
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

          const m = new T.InstancedMesh(o.geometry, mat, 1024);
          m.frustumCulled = false;
          m.userData.local = o.matrixWorld.clone();
          m.count = 0;
          m.receiveShadow = true;
          m.castShadow = name !== "wall_block";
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
  const back = [-1, 0, 1, 2, 3].map(() => {
    const o = assets.lab_backdrop.clone();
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
  const updateBoss = mantis(world, bossModel, D);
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
  assets.boss_projectile = bolt;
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
    for (const [id, asset] of Object.entries(assets)) {
      if (
        id === "crt" ||
        id === "lab_backdrop" ||
        (id.startsWith("boss_") && id !== "boss_projectile")
      )
        continue;
      if (id in sizes && id !== "vertical") moduleAt(id, 128, 120, 0);
      else warm.add(asset);
    }
    warm.position.x = 128;
    world.add(warm);
    cam.position.set(128, 0, D);
    const target = composer.readBuffer;
    renderer.setRenderTarget(target);
    try {
      await renderer.compileAsync(scene, cam);
      renderer.render(scene, cam);
    } finally {
      renderer.setRenderTarget(null);
      world.remove(warm);
      warm.clear();
      for (const batch of batches.values()) for (const m of batch) m.count = 0;
    }
  }
  const grip = new T.Vector3();
  return (
    d: Debug,
    state: State | undefined,
    voxel: boolean,
    yaw: number,
    pitch: number,
    zoom: number,
    close: boolean,
    pickupAge: number,
  ) => {
    const theater = state ? state.presentationMode === "theater" : !voxel,
      stage = !!state && !theater && !voxel;
    const tankLight = atmosphereAt(
      stage ? state!.theme : "theater",
      d.frame,
      stage,
      state?.worldX,
    );
    blackBackdrop = !theater && !stage;
    background.setHex(blackBackdrop ? 0 : 0x080e1d);
    crt.visible = theater;
    world.visible = !theater;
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
      focus.set(target.x, 120 - target.y + 31, 0);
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
    if (!theater) {
      if (voxel) pixels ??= voxelPool();
      if (pixels) {
        pixels.visible = voxel;
        pixels.count = 0;
      }
      const frame = d.frame;
      arena.visible =
        !portrait && stage && !!state?.isBossRoom && state.act === 1;
      updateBoss(
        state,
        portrait,
        stage && state?.act === 1 && (!portrait || target === boss),
        yaw,
      );
      truss.visible = stage && !close && state?.theme !== "canyon";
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

      flash.intensity = 0;
      sparks.count = 0;
      halo.visible = trail.visible = false;
      lamps.forEach((l) => (l.intensity = 0));
      pools.forEach((o) => (o.visible = false));
      batches.forEach((b) => b.forEach((m) => (m.count = 0)));
      const scroll = state?.scrollX ?? 0;
      back.forEach((o, i) => {
        o.visible = stage && !arena.visible && state?.theme !== "canyon";
        o.scale.setScalar(1.26);
        o.position.set(
          (i - 1) * 161 - (((state?.worldX ?? scroll) * 0.36) % 161),
          -18,
          -122,
        );
      });
      const tiles = portrait ? [] : (state?.playfield ?? grid(d, false));
      cells.clear();
      used.clear();
      for (const c of [doors, signs, tanks]) {
        c.top.fill(256);
        c.bottom.fill(0);
      }
      const origin = tiles[0]?.x ?? 0;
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
          if (c === doors) moduleAt("door_airlock", cx, cy, z, k, k);
          else if (c === signs) moduleAt("exit", cx, cy, z, 25 * k, 9 * k);
          else {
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
      function family(t: (typeof tiles)[number]) {
        const id = t.tile & 255;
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
      for (const t of tiles) {
        const { x, y } = t;
        if (t.clipTop < (state?.splitY ?? 0)) continue;
        if (stage) {
          if (t.semantic === "sky" || t.semantic === "lab") continue;
          const id = y * 512 + x,
            kind = family(t);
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
            if (kind === "floor_deck") moduleAt(kind, cx, y, z, w / 32, h / 31);
            else if (kind === "vertical")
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
          if (
            a !== hero &&
            (a.kind === "boss_mantis" ||
              a.kind === "explosion" ||
              (!a.oamIndices.length &&
                !["flyer", "gunner", "boss_projectile"].includes(a.kind)))
          )
            continue;
          const name =
            a === hero
              ? "ryu"
              : (a.kind === "projectile" ? "ninpo_" + hero.ninpoType : a.kind)
                  .replace("vacuum_wave", "vacuum")
                  .replace("invincible_wheel", "fire_wheel");
          const asset =
            assets[name] ?? assets["ninpo_" + name] ?? assets.pickup_orb;
          const id = name + a.slot;
          let model = pools.get(id);
          if (!model) {
            model = asset.clone();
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
              const mist = new T.Sprite(aura);
              mist.scale.set(36, 36, 1);
              model.add(mist);
            }
            world.add(model);
            pools.set(id, model);
          }
          model.visible = !portrait || a === target;
          if (a === hero) model.rotation.y = portrait ? -yaw : 0;
          pose(model, a, state, tiles);
          if (name.startsWith("ninpo_")) model.rotation.z = d.frame * 0.24;
          if (portrait) continue;
          if (a.kind === "container" && lamp < 4) {
            const l = lamps[lamp++];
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
      if (!portrait && state && hero && boss?.hp !== 0) {
        const event = state.events.find(
          (e) => e.type !== "slash" && e.type !== "jump",
        );
        const blast = state.entities.find((e) => e.kind === "explosion");

        if (
          boss?.hitFlash ||
          event ||
          blast ||
          hero.action === "hurt" ||
          pickupAge < 10
        ) {
          const target = boss?.hitFlash
            ? { x: bossModel.position.x, y: 120 - bossModel.position.y }
            : event
              ? (state.entities.find((a) => a.slot === event.slot) ?? hero)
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
          for (let i = 0; i < 32; i++) {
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
      for (const batch of batches.values())
        for (const mesh of batch) {
          mesh.visible = mesh.count > 0;
          if (mesh.count) {
            mesh.instanceMatrix.clearUpdateRanges();
            mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
            mesh.instanceMatrix.needsUpdate = true;
          }
        }
    const start = performance.now();
    composer.render();
    return performance.now() - start;
  };
}
