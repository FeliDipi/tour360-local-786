import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

/**
 * Solo en `npm run dev`: permite que el editor guarde la configuración
 * directamente en public/data/tour-config.json (POST /__tour/save).
 */
const tourSavePlugin = (): Plugin => ({
  name: "tour-save",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/__tour/save", (req, res) => {
      if (req.method !== "POST") {
        res.statusCode = 405;
        res.end("Method not allowed");
        return;
      }

      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", async () => {
        try {
          const config = JSON.parse(body);
          if (!Array.isArray(config?.panoramas)) {
            throw new Error("La config no tiene 'panoramas'");
          }
          const target = resolve(server.config.root, "public/data/tour-config.json");
          await writeFile(target, JSON.stringify(config, null, 2) + "\n", "utf-8");
          res.statusCode = 200;
          res.end("ok");
        } catch (error) {
          res.statusCode = 400;
          res.end(error instanceof Error ? error.message : String(error));
        }
      });
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tourSavePlugin()],
});
