const { chromium } = require("playwright"),
  fs = require("node:fs");
(async () => {
  if (process.env.PWDEBUG) throw Error("Disable debug mode");
  const hazards = process.argv.includes("--hazards");
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.HEADLESS_SHELL,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      deviceScaleFactor: 2,
      viewport: { width: hazards ? 1500 : 2000, height: hazards ? 2800 : 2000 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
      if (m.type() === "log") console.log(m.text());
    });
    await page.route("**/*", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/")
        return route.fulfill({
          contentType: "text/html",
          body: '<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/build/three.module.js"}}</script>',
        });
      if (
        !/^\/(build|examples|models)\/[\w./-]+$/.test(path) ||
        path.includes("..")
      )
        return route.abort();
      return route.fulfill({
        path:
          (path.startsWith("/models/")
            ? "public/assets"
            : "node_modules/three") + path,
      });
    });
    await page.goto("http://studio.local/");
    await page.evaluate(
      async ({ models, hazards }) => {
        const T = await import("three"),
          { GLTFLoader } = await import("/examples/jsm/loaders/GLTFLoader.js"),
          { RoomEnvironment } =
            await import("/examples/jsm/environments/RoomEnvironment.js");
        const renderer = new T.WebGLRenderer({
          antialias: true,
          preserveDrawingBuffer: true,
        });
        renderer.setPixelRatio(2);
        renderer.setSize(hazards ? 1500 : 2000, hazards ? 2800 : 2000);
        document.body.append(renderer.domElement);
        renderer.toneMappingExposure = 0.88;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        const scene = new T.Scene(),
          loader = new GLTFLoader(),
          cam = new T.PerspectiveCamera(26, 1, 0.1, 1000);
        scene.background = new T.Color(0x111b2b);
        scene.environment = new T.PMREMGenerator(renderer).fromScene(
          new RoomEnvironment(),
        ).texture;
        for (const [x, y, z, c, p] of [
          [5, 8, 6, 0xffeee1, 3],
          [-2, 3, -3, 0x77ccff, 6],
        ]) {
          const l = new T.DirectionalLight(c, p);
          l.position.set(x, y, z);
          scene.add(l);
        }
        const assets = {};
        for (const m of models) {
          const obj = (await loader.loadAsync("/models/" + m.file)).scene;
          for (const j of m.joints)
            if (!obj.getObjectByName(j))
              throw Error("missing " + m.id + "/" + j);
          obj.traverse((n) => {
            if (n.scale.toArray().some((v) => !Number.isFinite(v) || !v))
              throw Error(m.id + " scale");
            if (!n.isMesh) return;
            const a = n.material;
            if (
              [
                a.opacity,
                a.metalness,
                a.roughness,
                ...a.color.toArray(),
                ...a.emissive.toArray(),
              ].some((x) => !(x >= 0 && x <= 1))
            )
              throw Error(m.id + " material");
            for (const t of Object.values(a))
              if (
                t?.isTexture &&
                (t.image.width !== 512 || t.image.height !== 512)
              )
                throw Error(m.id + " texture");
          });
          if (hazards && models.indexOf(m) >= 44) {
            const bounds = new T.Box3().setFromObject(obj, true);
            const actual = bounds.getSize(new T.Vector3()).toArray();
            if (actual.some((v, i) => Math.abs(v - m.size[i]) > 0.0001))
              throw Error(m.id + " bounds");
            if (m.id.endsWith("_floor")) {
              for (const x of [-15.99, -12, -4, 0, 4, 12, 15.99]) {
                const hit = new T.Raycaster(
                  new T.Vector3(x, 5, 0),
                  new T.Vector3(0, -1, 0),
                ).intersectObject(obj, true)[0];
                if (!hit || Math.abs(hit.point.y) > 0.0001)
                  throw Error(m.id + " tread " + x);
              }
            }
            console.log(
              m.id,
              actual.map((x) => x.toFixed(3)).join(" x "),
              bounds.min.y.toFixed(4),
            );
          }
          assets[m.id] = obj;
        }
        const boss = assets.boss_night_diver;
        boss.updateMatrixWorld();
        const core = boss
          .getObjectByName("weakCore")
          .getWorldPosition(new T.Vector3())
          .toArray();
        if (core.join() !== "11,12,0") throw Error("weakCore " + core);
        function vertices(name, sign) {
          const values = [],
            v = new T.Vector3();
          boss.getObjectByName(name).traverse((o) => {
            if (!o.isMesh) return;
            const a = o.geometry.attributes.position;
            for (let i = 0; i < a.count; i++) {
              v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
              values.push(
                [v.x, v.y, v.z * sign].map((x) => Math.round(x * 10000)).join(),
              );
            }
          });
          return values.sort();
        }
        for (const n of ["arm", "leg", "claw"]) {
          const l = vertices(n + "L", -1),
            r = vertices(n + "R", 1);
          if (
            !l.length ||
            l.length !== r.length ||
            l.some((x, i) => x !== r[i])
          )
            throw Error(n + " asymmetric");
          console.log(n, l.length, "mirrored vertices per side");
        }
        console.log("weakCore", core.join(), "scale/material/texture errors 0");
        console.log("GLTFLoader OK", models.length);
        renderer.setScissorTest(true);

        const views = hazards
          ? models.slice(44, 51).flatMap(({ id }) => [
              [id, 0],
              [id, -40],
              [id, 68],
            ])
          : [
              ["boss_night_diver", -90],
              ["boss_night_diver", -45],
              ["boss_night_diver", 0],
              ["boss_night_diver", -135],
              ...models
                .slice(28, 44)
                .map((m) => [
                  m.id,
                  m.id.startsWith("pickup")
                    ? -10
                    : m.id.includes("backdrop")
                      ? -6
                      : m.id.includes("arena")
                        ? -12
                        : -27,
                ]),
            ];
        for (const [i, [id, angle]] of views.entries()) {
          const o = assets[id].clone();
          o.rotation.y = (angle * Math.PI) / 180;
          if (hazards)
            o.rotation.x = i % 3 === 0 ? 0 : i % 3 === 1 ? 0.31 : 0.55;
          else if (i >= 4 && i <= 11) o.rotation.x = 0.26;
          const box = new T.Box3().setFromObject(o, true),
            size = box.getSize(new T.Vector3());
          o.position.sub(box.getCenter(new T.Vector3()));
          scene.add(o);
          cam.position.set(
            0,
            0,
            Math.max(size.x, size.y) * 2.48 + size.z * 0.38,
          );
          const x = (i % (hazards ? 3 : 4)) * 500,
            y =
              (hazards ? 2400 : 1600) - 400 * Math.floor(i / (hazards ? 3 : 4));
          cam.aspect = 1.25;
          cam.position.z =
            Math.max(size.x / 1.25, size.y) * (hazards ? 2.75 : 2.42) +
            size.z * 0.34;
          cam.updateProjectionMatrix();
          renderer.setViewport(x, y, 499, 399);
          renderer.setScissor(x, y, 499, 399);
          renderer.render(scene, cam);
          scene.remove(o);
          const label = document.createElement("div");
          label.style =
            "position:absolute;color:#92c4dc;font:14px monospace;left:" +
            (x + 14) +
            "px;top:" +
            ((hazards ? 2409 : 1609) - y) +
            "px";
          label.textContent = hazards
            ? id.toUpperCase() + "   /   " + angle + "°"
            : i < 4
              ? "NIGHT DIVER   /   " + [0, 45, 90, -45][i] + "°"
              : id.toUpperCase();
          document.body.append(label);
        }
      },
      {
        models: JSON.parse(fs.readFileSync("public/assets/manifest.json"))
          .models,
        hazards,
      },
    );
    fs.mkdirSync(".verify", { recursive: true });
    if (errors.length) throw Error(errors.join("\n"));
    await page.screenshot({
      path: hazards
        ? ".verify/act2-hazards-preview.png"
        : ".verify/act2-assets-preview.png",
    });
    if (hazards && process.argv.includes("--proof")) {
      await page.evaluate(() => (document.body.style.zoom = "0.4"));
      await page.screenshot({
        path: ".verify/hazards-proof.png",
        scale: "css",
        clip: { x: 0, y: 0, width: 600, height: 1120 },
      });
    }
  } finally {
    await browser.close();
  }
})();
