import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import roms from "./public/roms/manifest.json";
import assets from "./public/assets/manifest.json";
export default defineConfig({
  define: {
    __ROMS__: JSON.stringify(roms),
    __MODELS__: JSON.stringify(assets.models.map(({ id }) => ({ id }))),
  },
  publicDir: false,
  base: "./",
  build: {
    outDir: "dist-portable",
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: "offline",
      enforce: "post",
      generateBundle: {
        order: "post",
        handler(_, bundle) {
          const data: Record<string, string> = {};
          function pack(path: string, sha: string) {
            const buf = readFileSync("public" + path);
            if (createHash("sha256").update(buf).digest("hex") !== sha)
              throw Error(path);
            data[path] = gzipSync(buf, { level: 9 }).toString("base64");
          }
          if (roms.length !== 4) throw Error("Unexpected library");
          for (const r of roms) {
            if (!/^\/roms\/(thwaite|driar|240pee|annalog)\.nes$/.test(r.url))
              throw Error(r.url);
            pack(r.url, r.sha256);
          }
          for (const m of assets.models)
            pack("/assets/models/" + m.file, m.sha256);
          const page = bundle["index.html"];
          if (page.type !== "asset") throw Error("Missing page");
          let html = String(page.source).replace(
            /<script[^>]*src=[^>]*><\/script>|<link[^>]*stylesheet[^>]*>/g,
            "",
          );
          for (const [id, item] of Object.entries(bundle)) {
            if (item.type === "chunk") {
              if (item.imports.length || item.dynamicImports.length)
                throw Error("External chunk");
              html = html.replace(
                "</body>",
                () =>
                  "<script>window.offline=" +
                  JSON.stringify(data) +
                  '</script><script type="module">' +
                  item.code.replace(/<\/script/gi, "<\\/script") +
                  "</script></body>",
              );
            } else if (id.endsWith(".css"))
              html = html.replace(
                "</head>",
                () => "<style>" + item.source + "</style></head>",
              );
            else if (id !== "index.html") throw Error(id);
            delete bundle[id];
          }
          this.emitFile({
            type: "asset",
            fileName: "xiaobawang.html",
            source: html,
          });
        },
      },
    },
  ],
});
