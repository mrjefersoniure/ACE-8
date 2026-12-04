import cors from "cors";
import express, { Express } from "express";
import path from "path";
import { AppContainerFactory, AppDependencies } from "./presentation/factories/AppContainerFactory.js";
import { errorHandler } from "./presentation/middlewares/errorHandler.js";
import { createApiRouter } from "./presentation/routes/createApiRouter.js";
import { createDocsRouter } from "./presentation/routes/createDocsRouter.js";

/**
 * Composition Root / Facade da aplicação Express.
 */
export function createApp(deps?: AppDependencies): Express {
  const container = deps ?? AppContainerFactory.createWithPrisma();
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use(express.static(path.join(process.cwd(), "public")));
  app.use("/api-explorer", createDocsRouter());
  app.use("/api", createApiRouter(container));

  app.use((_req, res) => {
    res.status(404).json({
      error: "ROUTE_NOT_FOUND",
      message: "Endpoint não encontrado.",
    });
  });

  app.use(errorHandler);

  return app;
}
