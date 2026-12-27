import "dotenv/config";
import express from "express";
import path from "path";
import {
  fileURLToPath,
} from "url";
import {
  initRuntimeStore,
} from "./server/accessControl.ts";
import {
  SERVER_REFRESH_INTERVAL_MS,
  runServerMaintenanceTick,
} from "./server/services/gemini.ts";
import { registerSystemRoutes } from "./server/routes/system.ts";
import { registerAdminRoutes } from "./server/routes/admin.ts";
import { registerFilologRoutes } from "./server/routes/filolog.ts";
import { registerSyntaxRoutes } from "./server/routes/syntax.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

async function createServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  // Buzuq yoki juda katta JSON uchun HTML emas, tushunarli JSON javob
  app.use((err: any, _req: any, res: any, next: any) => {
    if (err?.type === "entity.too.large") {
      res.status(413).json({ error: "So‘rov hajmi 1 MB dan oshmasligi kerak." });
    } else if (err?.type === "entity.parse.failed") {
      res.status(400).json({ error: "So‘rov formati noto‘g‘ri." });
    } else {
      next(err);
    }
  });
  // Minimal security headers
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  registerSystemRoutes(app);
  registerAdminRoutes(app);
  registerFilologRoutes(app);
  registerSyntaxRoutes(app);

  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }
  const refreshTimer = setInterval(
    runServerMaintenanceTick,
    SERVER_REFRESH_INTERVAL_MS
  );
  refreshTimer.unref();
  await initRuntimeStore();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FILOLOG AI server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start FILOLOG AI server:", err);
  process.exit(1);
});
