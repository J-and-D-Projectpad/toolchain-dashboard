import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath, URL } from "node:url";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

function versionStamp() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return {
    name: "generate-version-json",
    closeBundle() {
      const outDir = resolve(process.cwd(), "dist");
      mkdirSync(outDir, { recursive: true });
      writeFileSync(
        resolve(outDir, "version.json"),
        JSON.stringify({ version: stamp }, null, 2),
      );
    },
  };
}

// Der Tool-Katalog wird nur in src/data gepflegt. Für externe Abrufer wird er
// zusätzlich unter <base>/data/management-tools.json bereitgestellt
// (im Dev-Server direkt, im Build als Datei) – keine zweite Kopie in public/.
const CATALOGUE = resolve(process.cwd(), "src/data/management-tools.json");
function publishCatalogue() {
  return {
    name: "publish-tool-catalogue",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.endsWith("/data/management-tools.json")) return next();
        res.setHeader("Content-Type", "application/json");
        res.end(readFileSync(CATALOGUE));
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "data/management-tools.json",
        source: readFileSync(CATALOGUE, "utf8"),
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [vue(), versionStamp(), publishCatalogue()],
  // Basis-Pfad über VITE_BASE (.env) änderbar; Router liest ihn über BASE_URL.
  base: loadEnv(mode, process.cwd(), "").VITE_BASE || "/tc/Dashboard/",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  build: {
    outDir: "dist",
    target: "esnext",
    assetsDir: "assets",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
      },
    },
  },
}));
