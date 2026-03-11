import express, { type NextFunction, type Request, type Response } from "express";
import session from "express-session";
import memorystore from "memorystore";
import path from "path";
import { registerRoutes } from "./routes";
import { log, serveStatic, setupVite } from "./vite";
import { ensureDatabaseCompatibility } from "./db";
import { storage } from "./storage";
import { startReminderWorker } from "./reminders";

const app = express();
const MemoryStore = memorystore(session);
const JSON_BODY_LIMIT = process.env.JSON_BODY_LIMIT || "8mb";

app.use(
  session({
    secret: process.env.SESSION_SECRET || "petclinic-dev-secret",
    resave: false,
    saveUninitialized: false,
    store: new MemoryStore({
      checkPeriod: 24 * 60 * 60 * 1000,
    }),
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }),
);

app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: JSON_BODY_LIMIT }));
app.use("/attached_assets", express.static(path.resolve(import.meta.dirname, "..", "attached_assets")));

app.use("/api", (req, res, next) => {
  if (req.path.startsWith("/auth/")) return next();
  if (!req.session.userId) {
    return res.status(401).json({ error: "Vui lòng đăng nhập để tiếp tục" });
  }
  return next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const pathName = req.path;
  let capturedJsonResponse: Record<string, any> | undefined;

  const originalResJson = res.json;
  res.json = function patchedJson(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    if (!pathName.startsWith("/api")) return;
    const duration = Date.now() - start;
    let logLine = `${req.method} ${pathName} ${res.statusCode} in ${duration}ms`;
    if (capturedJsonResponse) {
      const jsonStr = JSON.stringify(capturedJsonResponse);
      logLine += ` :: ${jsonStr.length > 80 ? `${jsonStr.slice(0, 77)}...` : jsonStr}`;
    }
    if (logLine.length > 240) logLine = `${logLine.slice(0, 237)}...`;
    log(logLine);
  });

  next();
});

(async () => {
  await ensureDatabaseCompatibility();
  const server = await registerRoutes(app);
  startReminderWorker(storage);

  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    if (err?.type === "entity.too.large") {
      return res.status(413).json({ error: "Payload quá lớn. Vui lòng giảm kích thước ảnh/tệp tải lên." });
    }
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ error: message });
  });

  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number.parseInt(process.env.PORT || "5000", 10);
  const listenOptions: Parameters<typeof server.listen>[0] = {
    port,
    host: "0.0.0.0",
    ...(process.platform !== "win32" ? { reusePort: true } : {}),
  };

  server.listen(listenOptions, () => {
    log(`serving on port ${port}`);
  });
})();
