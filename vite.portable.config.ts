import { modelManifest } from "./src/remaster/modelManifest";
import { defineConfig } from "vite";
import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import roms from "./public/roms/manifest.json";
import assets from "./public/assets/manifest.json";
import { localPath } from "./src/cartridge/local";
import { NG3 } from "./src/shared";
const allowed = new Map([
  [
    "thwaite",
    "3543ebf804f80abb19acfde4630a909a7485e2d69487900fd93b5698c412adc5",
  ],
  ["driar", "b45b0e075ac21eb11cff7c0607a23eaf586a318e4d944aaf7af3e1b0d7cbfea1"],
  [
    "240pee",
    "a1739d0a80b36ec0dd1676de9e8734c8ca9662d8020f7eabfb9392fe10f205d7",
  ],
  [
    "annalog",
    "4f485e6583b3543ec6976c618c0bcfccd2a164ed7018cf92ff8c0f27b507061d",
  ],
]);
export function checkLibrary(library: typeof roms) {
  const remaining = new Map(allowed);
  for (const r of library) {
    if (
      !remaining.has(r.name) ||
      remaining.get(r.name) !== r.sha256 ||
      r.url !== "/roms/" + r.name + ".nes" ||
      !r.license ||
      !r.source
    )
      throw Error("Unexpected or duplicate ROM: " + r.url);
    remaining.delete(r.name);
  }
  if (remaining.size) throw Error("Missing ROM: " + [...remaining.keys()]);
}
checkLibrary(roms);

export function auditPortable(html: string) {
  const markup = html.replace(
    /(<script\b[^>]*>)[\s\S]*?<\/script>/gi,
    "$1</script>",
  );
  if (
    /<script\b[^>]*\bsrc\s*=|<link\b[^>]*stylesheet|url\(\s*["']?(?:https?:|\/)|@import\s/i.test(
      markup,
    )
  )
    throw Error("External portable resource");
  // Adapter and replays contain a legitimate SHA identifier.
  if (
    /NES\x1a|(?:["']|base64,)TkVTG[g-v][A-Za-z0-9+/]{15,}|gamegame-unzipped|roms-local[\\/]|\.verify[\\/]|ng3\.nes\b/i.test(
      html,
    )
  )
    throw Error("Forbidden ROM or local data signature");
  for (const [, name] of html.matchAll(/\/roms\/([^/"']+)\.nes\b/gi))
    if (!allowed.has(name)) throw Error("Unexpected ROM filename: " + name);
}

export default defineConfig({
  define: {
    __ROMS__: JSON.stringify(roms),
    __MODELS__: JSON.stringify(modelManifest(assets.models)),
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
            if (path.endsWith(".glb") && buf.includes("NES\x1a"))
              throw Error("Embedded NES signature in " + path);
            data[path] = gzipSync(buf, { level: 9 }).toString("base64");
          }
          const chunks = Object.values(bundle).filter(
            (item) => item.type === "chunk",
          );
          const entry = chunks[0];
          if (
            chunks.length !== 1 ||
            !entry.isEntry ||
            entry.imports.length ||
            entry.dynamicImports.length
          )
            throw Error("Expected one self-contained entry chunk");
          for (const r of roms) pack(r.url, r.sha256);
          const includeLocalNg3 =
            process.env.XBW_CLEAN_PORTABLE !== "1" && existsSync(localPath);
          if (includeLocalNg3) {
            const buf = readFileSync(localPath);
            if (createHash("sha256").update(buf).digest("hex") !== NG3)
              throw Error("Unexpected local NG3 ROM SHA-256");
            data["/__local-rom/ng3"] = gzipSync(buf, { level: 9 }).toString(
              "base64",
            );
          }
          for (const m of assets.models)
            pack("/assets/models/" + m.file, m.sha256);
          const page = bundle["index.html"];
          if (page?.type !== "asset") throw Error("Missing page");
          // Strip only the tags we are about to inline. Reject unrelated URLs.
          let html = String(page.source).replace(
            /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>|<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi,
            (tag, src, href) => {
              const file = (src ?? href).replace(/^\.\//, "");
              if (src && file === entry.fileName) return "";
              if (
                href &&
                file.endsWith(".css") &&
                bundle[file]?.type === "asset" &&
                /stylesheet/i.test(tag)
              )
                return "";
              return tag;
            },
          );
          if (!html.includes("</head>") || !html.includes("</body>"))
            throw Error("Missing HTML insertion point");
          for (const [id, item] of Object.entries(bundle)) {
            if (item.type === "chunk") {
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
          auditPortable(html);
          console.info(
            "[portable]",
            Buffer.byteLength(html),
            "bytes, 1 entry,",
            roms.length,
            "approved ROMs" + (includeLocalNg3 ? " + local NG3," : ","),
            assets.models.length,
            "models, SHA-256 and inline checks passed",
          );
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
