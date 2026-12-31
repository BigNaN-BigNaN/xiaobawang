import { modelManifest } from "./src/remaster/modelManifest";
import { scanRoms } from "./src/cartridge/library";
import assets from "./public/assets/manifest.json";
import { defineConfig } from "vite";
import { createReadStream, existsSync } from "node:fs";
import { localPath } from "./src/cartridge/local";
export default defineConfig({
  define: {
    __ROMS__: JSON.stringify(scanRoms()),
    __MODELS__: JSON.stringify(modelManifest(assets.models)),
  },
  server: {
    host: "127.0.0.1",
    cors: false,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/temp/**",
        "**/roms-local/**",
        "**/.verify/**",
      ],
    },
  },
  plugins: [
    {
      name: "local-cartridge",
      configurePreviewServer(server) {
        install(server);
      },
      configureServer(server) {
        install(server);
      },
    },
  ],
});
function install(
  server: import("vite").ViteDevServer | import("vite").PreviewServer,
) {
  server.middlewares.use((req, res, next) => {
    if (req.url != "/__local-rom/ng3") return next();
    if (
      !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        req.socket.remoteAddress || "",
      ) ||
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || "") ||
      req.headers["sec-fetch-site"] === "cross-site" ||
      req.method !== "GET" ||
      !existsSync(localPath)
    ) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    createReadStream(localPath)
      .on("error", () => res.destroy())
      .pipe(res);
  });
}
