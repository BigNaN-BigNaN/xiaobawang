import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  sampleSprite,
  type Actor,
  type RemasterFrameState as State,
  type EmulatorDebugSnapshot as Debug,
} from "../shared";
import { grid } from "../emulator/ng3";

const sizes: Record<string, number[]> = {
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
function pose(model: T.Object3D, a: Actor, state: State) {
  const get = (id: string) => model.getObjectByName(id)!;
  const f = state.frame,
    wave = Math.sin(f * 0.36);
  model.position.set(a.x, 120 - a.y, 6);
  model.scale.set(a.facing, 1, 1);
  if (a.kind === "container") {
    model.rotation.y = f * 0.035;
    get("runes").rotation.z = f * 0.06;
    get("runes").scale.setScalar(1 + 0.08 * wave);
    return;
  }
  if (a.kind === "crawler") {
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const key = s + "_" + t;
        get("foot" + key).rotation.z = wave * s * t * 0.32;
        get("piston" + key).rotation.z = -wave * s * t * 0.55;
      }
    return;
  }
  const hero = a === state.hero,
    act = hero ? state.hero!.action : "run",
    slash = act === "slash",
    low = act === "crouch",
    hangSlash = hero && a.typeId === 0x0f,
    airSlash = hero && a.typeId === 0x12,
    hanging = act === "hang" || hangSlash,
    high = hanging || act === "climb",
    air = act === "jump" || act === "fall" || airSlash;
  get("contactShadow").visible = !high && !air;
  const stride = act === "run" ? wave * (hero ? 0.9 : 0.56) : 0.33;
  const body = get("torso"),
    hip = get("pelvis");
  body.rotation.z =
    act === "hurt"
      ? 0.52
      : high
        ? 0.06
        : low
          ? -0.31
          : slash
            ? -0.56
            : act === "run"
              ? -0.39
              : -0.14;
  body.rotation.y = slash && !hangSlash ? -0.45 : 0.24;
  hip.rotation.z = act === "jump" ? (-Math.PI * 2 * (f % 24)) / 24 : 0;
  hip.position.y = low ? -10 : high ? -3 : air ? 0 : -1;
  get("head").rotation.z = -body.rotation.z * 0.75;
  if (hero) {
    get("scarfTail1").rotation.z = -body.rotation.z + 0.25 * wave;
    get("scarfTail2").rotation.z = 0.42 * Math.sin(f * 0.35 - 1);
  }
  if (air && !airSlash) {
    body.rotation.z = -0.87;
    hip.rotation.z = act === "jump" ? (-Math.PI * 2 * ((f + 9) % 24)) / 24 : 0;
  }
  if (hanging) {
    const pipe = state.playfield.find(
      (t) =>
        t.semantic === "pipe" &&
        t.palette === 1 &&
        (t.tile & 255) !== 0xbe &&
        a.x >= t.x &&
        a.x < t.x + 8 &&
        Math.abs(t.y - a.y) < 32,
    );
    // Keep the crown below the pipe radius while the raised glove overlaps its underside.
    hip.position.y = pipe ? a.y - (pipe.y + 2) - 20.3 : -1;
  }
  for (const side of ["L", "R"]) {
    const s = side === "R" ? 1 : -1;
    const arm = get("arm" + side),
      elbow = get("forearm" + side),
      leg = get("leg" + side),
      shin = get("shin" + side);
    leg.rotation.z = low
      ? 1.35 + s * 0.42
      : high
        ? 0.85 + s * wave * 0.55
        : air
          ? 1.15 + s * 0.8
          : stride * s + 0.21;
    shin.rotation.z = low
      ? -2.55
      : high || air
        ? -1.6
        : -0.42 - Math.max(0, -stride * s) * 0.68;
    arm.rotation.z = high
      ? 2.44 + s * wave * 0.24
      : slash
        ? s === 1
          ? 1.96
          : -0.94
        : -0.48 - s * stride;
    elbow.rotation.z = slash ? 0.6 : 1.28;
    if (low) {
      leg.rotation.z = s === 1 ? 1.8 : 0.74;
      shin.rotation.z = s === 1 ? -1.93 : -2.46;
      arm.rotation.z = s === 1 ? 0.94 : -0.44;
      elbow.rotation.z = s === 1 ? 1.36 : 1.78;
    }
    if (air) {
      leg.rotation.z = 1.88 + s * 0.36;
      shin.rotation.z = -2.46;
      if (!airSlash) {
        arm.rotation.z = 1.05 + s * 0.43;
        elbow.rotation.z = 1.6;
      }
    }
    if (high) {
      arm.rotation.z = hanging ? 2.91 + s * 0.42 : 1.32 + s * wave * 0.51;
      elbow.rotation.z = hanging ? 0.38 : 0.7;
      leg.rotation.z = hanging ? 0.48 + s * 0.27 : 1.34 + s * wave * 0.4;
      shin.rotation.z = hanging ? -1.15 : -1.32;
      if (!hanging) hip.position.y = -1;
      if (hangSlash && s === 1) {
        arm.rotation.z = 0.83;
        elbow.rotation.z = 0.65;
      }
    }
    if (s === 1) {
      const sword = get("swordPivot");
      sword.rotation.z =
        (slash
          ? 0.14 + (3 - state.hero!.slashFrame) * 0.32
          : hero
            ? act === "run"
              ? -3.12
              : -2.76
            : 0.84) -
        body.rotation.z -
        arm.rotation.z -
        elbow.rotation.z;
      sword.visible = !low && ((!high && !air) || hangSlash || airSlash);
    }
  }
  // Align grounded feet after flexion. Airborne positions stay anchored to RAM.
  if (!air && !high) {
    let sole = Infinity;
    for (const side of ["L", "R"]) {
      const l = get("leg" + side).rotation.z,
        k = l + get("shin" + side).rotation.z;
      sole = Math.min(
        sole,
        -8 * Math.cos(l) -
          9.65 * Math.cos(k) +
          Math.sin(k) -
          2.7 * Math.abs(Math.sin(k)),
      );
    }
    hip.position.y = -(hero ? 20 : 18) - sole;
  }
}

export async function stage(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  invalidate: () => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(768, 720, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-128, 128, 120, -120, 1, 850);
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
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -190,
    right: 190,
    top: 190,
    bottom: -190,
  });
  key.shadow.normalBias = 0.18;
  scene.add(key, rim, new T.HemisphereLight(0x3a5d8a, 0x2a1a18, 0.42));
  const loader = new GLTFLoader(),
    assets: Record<string, T.Group> = {};
  const loadModel = async (name: string) => {
    const g = (await loader.loadAsync("/assets/models/" + name + ".glb")).scene;
    g.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    assets[name] = g;
  };
  for (const name of ["ryu", "guard", "crawler", "container"])
    void loadModel(name)
      .then(invalidate)
      .catch((e) => console.warn(name, e));
  await Promise.all(
    "floor_deck steel_girder overhead_pipe copper_pipe valve bracket chamber wall_block lab_backdrop crt"
      .split(" ")
      .map(loadModel),
  );
  const crt = assets.crt,
    world = new T.Group();
  scene.add(crt, world);
  const tex = new T.CanvasTexture(source);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.NearestFilter;
  tex.minFilter = T.NearestFilter;
  tex.generateMipmaps = false;
  const overlay = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  flat.position.z = 1;
  overlay.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.MeshBasicMaterial({
        map: tex,
        toneMapped: false,
        depthTest: false,
      }),
    ),
  );
  const glass = new T.PlaneGeometry(201, 188, 48, 40),
    v = glass.attributes.position;
  for (let i = 0; i < v.count; i++)
    v.setZ(i, 7 - 3 * ((v.getX(i) / 100) ** 2 + (v.getY(i) / 94) ** 2));
  glass.computeVertexNormals();
  const screen = new T.Mesh(
    glass,
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  screen.position.y = 3;
  const sheen = new T.Mesh(
    glass,
    new T.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.065,
      roughness: 0.21,
      metalness: 1,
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
      a = -0.79 + u * 1.97,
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
  const pixels = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial({ roughness: 0.58 }),
    70000,
  );
  pixels.frustumCulled = false;
  sparks.frustumCulled = false;
  world.add(pixels);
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
      assets[name].traverse((o) => {
        if (o instanceof T.Mesh) {
          const m = new T.InstancedMesh(o.geometry, o.material, 1100);
          m.frustumCulled = false;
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
    transform.scale.set(w, h, 1);
    transform.rotation.z = angle;
    transform.updateMatrix();
    for (const m of batch) {
      m.setMatrixAt(m.count++, transform.matrix);
      m.instanceMatrix.needsUpdate = true;
    }
    transform.rotation.z = 0;
  }
  const back = [-1, 0, 1, 2, 3].map(() => {
    const o = assets.lab_backdrop.clone();
    world.add(o);
    return o;
  });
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
      stage = state?.presentationMode === "stage3d";
    blackBackdrop = !theater && !stage;
    background.setHex(blackBackdrop ? 0 : 0x080e1d);
    crt.visible = theater;
    world.visible = !theater;
    tex.needsUpdate = theater || !!state?.splitY;
    const hero = state?.hero,
      focus =
        close && hero
          ? new T.Vector3(hero.x + hero.facing * 10, 120 - hero.y, 4)
          : new T.Vector3(theater ? 0 : 128, 0, 0);
    cam.position
      .set(400 * Math.sin(yaw), 400 * Math.sin(pitch), 400 * Math.cos(yaw))
      .add(focus);
    cam.lookAt(focus);
    cam.zoom = zoom;
    cam.updateProjectionMatrix();
    key.target.position.copy(focus);
    key.target.updateMatrixWorld();
    key.position.set(-90, 170, 160).add(focus);
    if (!theater) {
      pixels.count = 0;
      flash.intensity = 0;
      sparks.count = 0;
      halo.visible = trail.visible = false;
      lamps.forEach((l) => (l.intensity = 0));
      pools.forEach((o) => (o.visible = false));
      batches.forEach((b) => b.forEach((m) => (m.count = 0)));
      const scroll = state?.scrollX ?? 0;
      back.forEach((o, i) => {
        o.visible = stage;
        o.position.set(i * 128 - (scroll % 128), -18, -48);
      });
      const tiles = state?.playfield ?? grid(d, false);
      const cells = new Map(tiles.map((t) => [t.y * 512 + t.x, t]));
      const used = new Set<number>();
      function family(t: (typeof tiles)[number]) {
        const id = t.tile & 255;
        switch (t.semantic) {
          case "rock":
            return "floor_deck";
          case "steel":
            return "steel_girder";
          case "wall":
            return t.palette === 2 ? "wall_block" : "chamber";
          case "pipe":
            if (t.palette === 1)
              return id === 0xbe ? "bracket" : "overhead_pipe";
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
      const sprites = state ? [...state.rawSprites] : d.oam;

      if (state && hero)
        for (const a of [hero, ...state.entities]) {
          if (!a.isSpecializedModel || !a.oamIndices.length) continue;
          const asset = assets[a === hero ? "ryu" : a.kind];
          if (!asset) {
            for (const i of a.oamIndices) sprites.push(d.oam[i]);
            continue;
          }
          const id = a.kind + a.slot;
          let model = pools.get(id);
          if (!model) {
            model = asset.clone();
            if (a === hero || a.kind === "guard") {
              const contact = new T.Sprite(contactMaterial);
              contact.name = "contactShadow";
              contact.scale.set(34, 4.6, 1);
              contact.position.set(0, -18.2, 5.8);
              model.add(contact);
            }
            if (a.kind === "container") {
              const mist = new T.Sprite(aura);
              mist.scale.set(36, 36, 1);
              model.add(mist);
            }
            world.add(model);
            pools.set(id, model);
          }
          model.visible = true;
          pose(model, a, state);
          if (a.kind === "container" && lamp < 4) {
            const l = lamps[lamp++];
            l.position.copy(model.position);
            l.position.z += 8;
            l.intensity = 210 + 90 * Math.sin(d.frame * 0.22);
          }
          if (a === hero && hero.action === "slash") {
            trail.visible = true;
            trail.children.forEach((m, i) => {
              const theta = -0.62 + ((i * 13 + d.frame) % 38) * 0.047,
                r = 27 + ((i * 7 + d.frame) % 10);
              m.position.set(r * Math.cos(theta), r * Math.sin(theta), 0.2);
              m.rotation.z = theta + 1.5;
            });
            const grip = model
              .getObjectByName("swordPivot")!
              .getWorldPosition(new T.Vector3());
            const arcY =
              hero.typeId === 0x0f || hero.typeId === 0x12 ? grip.y : 121 - a.y;
            trail.position.set(a.x + 5 * a.facing, arcY, 14);
            trail.scale.x = a.facing;
            trail.rotation.z = a.facing * (3 - hero.slashFrame) * 0.29;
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
      pixels.instanceMatrix.needsUpdate = true;
      if (pixels.instanceColor) pixels.instanceColor.needsUpdate = true;
      if (state && hero) {
        const event = state.events.find(
          (e) => e.type !== "slash" && e.type !== "jump",
        );
        const blast = state.entities.find((e) => e.kind === "explosion");
        if (event || blast || hero.action === "hurt" || pickupAge < 10) {
          const target = event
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
    renderer.render(scene, cam);
    if (state?.splitY) {
      // Composite the exact PPU rows in the same framebuffer, independent of camera.
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(
        0,
        canvas.height - state.splitY * 3,
        canvas.width,
        state.splitY * 3,
      );
      renderer.render(overlay, flat);
      renderer.setScissorTest(false);
      renderer.autoClear = true;
    }
  };
}
