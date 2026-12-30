const { chromium } = require("playwright"),
  fs = require("node:fs");
(async () => {
  if (process.env.PWDEBUG) throw Error("Disable debug mode");
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.HEADLESS_SHELL,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      deviceScaleFactor: 2,
      viewport: { width: 2000, height: 1440 },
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
      async (models) => {
        const T = await import("three"),
          { GLTFLoader } = await import("/examples/jsm/loaders/GLTFLoader.js"),
          { RoomEnvironment } =
            await import("/examples/jsm/environments/RoomEnvironment.js");
        const renderer = new T.WebGLRenderer({
          antialias: true,
          preserveDrawingBuffer: true,
        });
        renderer.setPixelRatio(2);
        renderer.setSize(2000, 1440);
        document.body.append(renderer.domElement);
        renderer.toneMappingExposure = 0.88;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        const scene = new T.Scene(),
          loader = new GLTFLoader(),
          cam = new T.PerspectiveCamera(26, 500 / 480, 0.1, 1000);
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
          assets[m.id] = obj;
        }
        console.log("GLTFLoader OK", models.length);
        renderer.setScissorTest(true);

        const views = [
          ["ryu", -90, 8, 0, 11.6],
          ["ryu", -45, 8, 0, 11.6],
          ["ryu", 0, 8, 0, 11.6],
          ["ryu", 0, 56, 15, 0],
          ["boss_mantis", -90, 91],
          ["boss_mantis", -45, 98],
          ["boss_mantis", 0, 96, 5],
          ["wall_block", -22, 21],
          ["flyer", -90, 30],
          ["flyer", -34, 32],
          ["crawler", -56, 36, 0, -2],
          ["crawler", -10, 35, 0, -2],
        ];
        for (const [i, [id, angle, h, x = 0, y = 0]] of views.entries()) {
          const o = assets[id].clone();
          if (id === "ryu") {
            const find = (n) => o.getObjectByName(n);
            find("swordBladeNormal").visible = i !== 3;
            find("swordBladePower").visible = i === 3;
            if (i === 3) {
              find("armR").rotation.z = 0.68;
              find("forearmR").rotation.z = 0.73;
              find("swordPivot").rotation.z = -1.04;
              find("armL").rotation.z = -0.52;
              find("forearmL").rotation.z = 0.73;
              find("legR").rotation.z = 0.34;
              find("legL").rotation.z = -0.38;
            }
          }
          scene.add(o);
          o.rotation.y = T.MathUtils.degToRad(angle);
          if (id === "crawler" || id === "flyer")
            o.rotation.x = i === 9 ? -0.21 : 0.33;
          cam.position.set(x, y, h / 2 / Math.tan((13 * Math.PI) / 180));
          const row = 2 - Math.floor(i / 4);
          renderer.setViewport((i % 4) * 500, row * 480, 500, 480);
          renderer.setScissor((i % 4) * 500, row * 480, 500, 480);
          renderer.render(scene, cam);
          scene.remove(o);
        }
      },
      JSON.parse(fs.readFileSync("public/assets/manifest.json")).models,
    );
    fs.mkdirSync(".verify", { recursive: true });
    if (errors.length) throw Error(errors.join("\n"));
    await page.screenshot({ path: ".verify/m0-r2-assets-preview.png" });
  } finally {
    await browser.close();
  }
})();
