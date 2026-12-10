import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { analyzeClientRequest, EngineError } from "./src/engine/analyzer.ts";
import { ENGINE_TEST_CASES } from "./src/engine/testCases.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "1mb" }));

  // Ensure all /api/* responses explicitly return JSON and never fall through to HTML
  app.use("/api", (_req, res, next) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      engine: "briefready-analysis-engine",
      hasGeminiKey: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
      ),
    });
  });

  app.get("/api/test-cases", (_req, res) => {
    res.json({ testCases: ENGINE_TEST_CASES });
  });

  app.post("/api/analyze", async (req: Request, res: Response) => {
    const clientRequest =
      typeof req.body?.clientRequest === "string" ? req.body.clientRequest : "";

    if (!clientRequest.trim()) {
      res.status(400).json({
        error: "Please paste a client project request before running analysis.",
        code: "EMPTY_INPUT",
      });
      return;
    }

    if (clientRequest.length > 25000) {
      res.status(400).json({
        error: "Client request is too long (maximum 25,000 characters).",
        code: "INPUT_TOO_LONG",
      });
      return;
    }

    try {
      const result = await analyzeClientRequest(clientRequest);
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof EngineError) {
        res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
        });
        return;
      }
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({
        error: message || "Unexpected server error during analysis.",
        code: "INTERNAL_ERROR",
      });
    }
  });

  // Catch any unknown /api/* route with JSON 404 instead of SPA index.html
  app.use("/api", (req: Request, res: Response) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
      code: "NOT_FOUND",
    });
  });

  // Express JSON error middleware (e.g., malformed JSON body in express.json)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api")) {
      const status =
        typeof (err as { status?: number })?.status === "number"
          ? (err as { status: number }).status
          : 400;
      const message =
        err instanceof Error ? err.message : "Invalid API request payload.";
      res.status(status).json({
        error: message,
        code: "BAD_REQUEST",
      });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*all", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BriefReady Server running at http://localhost:${PORT}`);
  });
}

startServer();
