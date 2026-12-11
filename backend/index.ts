// import "dotenv/config";
// import express, { Request, Response, NextFunction } from "express";
// import cors from "cors";
// import { createRequire } from "module";
// import { connectDB } from "./db/mongodb.js";
// import authRoutes from "./routes/auth.routes.js";
// import userRouter from "./routes/user.routes.js";
// import projectRouter from "./routes/project.routes.js";

// const require = createRequire(import.meta.url);
// const cookieParser = require("cookie-parser");

// const app = express();

// const corsOptions = {
//   origin: (origin: string | undefined, callback: Function) => {
//     const allowedOrigins = [
//       "http://localhost:5173",
//       "https://sitebuilder-rouge.vercel.app",
//     ];

//     if (!origin) return callback(null, true);

//     if (allowedOrigins.includes(origin)) {
//       return callback(null, true);
//     }

//     return callback(new Error("Not allowed by CORS"));
//   },
//   credentials: true,
//   methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
//   allowedHeaders: ["Content-Type", "Authorization"],
// };

// /* 🔥 THIS FIXES YOUR ERROR */
// app.use(cors(corsOptions));
// app.options("*", cors(corsOptions));
// app.use(express.json({ limit: "50mb" }));
// app.use(cookieParser());

// const port = process.env.PORT || 3000;

// // Routes
// app.get("/", (req: Request, res: Response) => {
//   res.send("Server is Live!");
// });

// // Health check
// app.get("/api/health", (_req: Request, res: Response) => {
//   res.json({ ok: true, message: "Backend is up" });
// });

// // Debug middleware to log all API requests
// app.use("/api", (req: Request, res: Response, next: NextFunction) => {
//   console.log(`[API REQUEST] ${req.method} ${req.originalUrl}`);
//   next();
// });

// // API routes
// app.use("/api/auth", authRoutes);
// app.use("/api/user", userRouter);
// app.use("/api/project", projectRouter);

// // Direct test route to verify Express is working
// app.post("/api/user/project-test", (req: Request, res: Response) => {
//   console.log("[TEST ROUTE] POST /api/user/project-test hit");
//   res.json({ success: true, message: "Direct route works", body: req.body });
// });

// // 404 for unmatched API routes (must be last)
// app.use("/api", (req: Request, res: Response) => {
//   console.warn("[404]", req.method, req.originalUrl);
//   res.status(404).json({ 
//     success: false, 
//     message: "API route not found", 
//     path: req.originalUrl 
//   });
// });

// // MongoDB Connection
// // Start Server only after DB connects
// connectDB()
//   .then(() => {
//     app.listen(port, () => {
//       console.log(`🚀 Server is running at http://localhost:${port}`);
//       console.log('\n📋 Registered API Routes:');
//       console.log('  POST   /api/user/project');
//       console.log('  GET    /api/user/project/:projectId');
//       console.log('  GET    /api/user/projects');
//       console.log('  GET    /api/user/credits');
//       console.log('  POST   /api/user/publish-toggle/:projectId');
//       console.log('  POST   /api/user/purchase-credits');
//     });
//   })
//   .catch((error) => {
//     console.error("❌ Failed to start server:", error);
//     process.exit(1);
//   });

import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { connectDB } from "./db/mongodb";
import authRoutes from "./routes/auth.routes";
import userRouter from "./routes/user.routes";
import projectRouter from "./routes/project.routes";
import cookieParser from "cookie-parser";

const app = express();

/* ---------------- CORS ---------------- */
const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, "");

const envOrigins = [process.env.TRUSTED_ORIGINS, process.env.TRUSTED_ORIGIN]
  .filter(Boolean)
  .flatMap((raw) => (raw || "").split(","))
  .map(normalizeOrigin)
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    "https://site-builder-nu-tawny.vercel.app",
    "https://site-builder-jeelmangukiya555-5409s-projects.vercel.app",
    "https://site-builder-git-main-jeelmangukiya555-5409s-projects.vercel.app",
    "https://sitebuilder-rouge.vercel.app",
    ...envOrigins,
  ])
);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    const normalizedOrigin = origin ? normalizeOrigin(origin) : undefined;
    const isLocalhost =
      !!normalizedOrigin && /^http:\/\/localhost:\d+$/.test(normalizedOrigin);

    if (
      !normalizedOrigin ||
      isLocalhost ||
      allowedOrigins.includes(normalizedOrigin)
    ) {
      return callback(null, true);
    }

    console.warn(`[CORS] Blocked origin: ${origin}`);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options("/{*splat}", cors(corsOptions));
app.use(express.json({ limit: "50mb" }));
app.use(cookieParser());

/* ---------------- DB CONNECTION ---------------- */
let isConnected = false;

async function ensureDB() {
  if (!isConnected) {
    await connectDB();
    isConnected = true;
    console.log("✅ MongoDB connected");
  }
}

// Ensure DB before every API request
app.use(async (req, res, next) => {
  // Keep health/root endpoints available even if DB is down.
  if (req.path === "/" || req.path === "/api/health") {
    return next();
  }

  try {
    await ensureDB();
    next();
  } catch (error: any) {
    return res.status(503).json({
      success: false,
      message: "Database unavailable. Check DATABASE_URL and network access.",
      error: error?.message || "Failed to connect to database",
    });
  }
});

/* ---------------- ROUTES ---------------- */

app.get("/", (_req: Request, res: Response) => {
  res.send("Server is Live!");
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, message: "Backend is up" });
});

// Debug middleware
app.use("/api", (req: Request, _res: Response, next: NextFunction) => {
  console.log(`[API REQUEST] ${req.method} ${req.originalUrl}`);
  next();
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRouter);
app.use("/api/project", projectRouter);

// Test route
app.post("/api/user/project-test", (req: Request, res: Response) => {
  res.json({ success: true, body: req.body });
});

// 404 handler
app.use("/api", (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
    path: req.originalUrl,
  });
});

/* ---------------- EXPORT (NO listen) ---------------- */
export default app;
