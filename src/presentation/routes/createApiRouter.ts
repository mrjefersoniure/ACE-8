import { Router } from "express";
import { z } from "zod";
import { AppDependencies } from "../factories/AppContainerFactory.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { validateBody } from "../middlewares/validateBody.js";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "TECHNICIAN", "COLLABORATOR"]).optional(),
  sector: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const createMaintenanceSchema = z.object({
  occurrence: z.string().min(3),
  unit: z.string().min(1),
  category: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  estimatedCost: z.number().nonnegative().optional(),
});

const transitionMaintenanceSchema = z.object({
  status: z.enum(["open", "in_progress", "completed", "cancelled"]),
  cancelReason: z.string().optional(),
});

const commentSchema = z.object({
  comment: z.string().min(1),
});

const createServiceOrderSchema = z.object({
  description: z.string().min(3),
  amount: z.number().positive(),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  unit: z.string().min(1),
  category: z.string().optional(),
  notes: z.string().optional(),
  maintenanceRequestId: z.string().uuid().optional(),
});

const transitionServiceOrderSchema = z.object({
  paymentStatus: z.enum(["pending", "approved", "paid", "rejected"]),
});

export function createApiRouter(deps: AppDependencies): Router {
  const router = Router();
  const auth = createAuthMiddleware(deps.tokenService);

  router.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "zaut-maintenance-api-mvp",
      timestamp: new Date().toISOString(),
    });
  });

  // Auth
  router.post("/auth/register", validateBody(registerSchema), deps.authController.register);
  router.post("/auth/login", validateBody(loginSchema), deps.authController.login);
  router.get("/auth/me", auth, deps.authController.me);

  // Manutenções
  router.get("/maintenances", auth, deps.maintenanceController.list);
  router.get("/maintenances/metrics", auth, deps.maintenanceController.metrics);
  router.get("/maintenances/:id", auth, deps.maintenanceController.getById);
  router.post(
    "/maintenances",
    auth,
    validateBody(createMaintenanceSchema),
    deps.maintenanceController.create
  );
  router.patch(
    "/maintenances/:id/status",
    auth,
    validateBody(transitionMaintenanceSchema),
    deps.maintenanceController.transitionStatus
  );
  router.post(
    "/maintenances/:id/comments",
    auth,
    validateBody(commentSchema),
    deps.maintenanceController.addComment
  );
  router.delete("/maintenances/:id", auth, deps.maintenanceController.remove);

  // Ordens de Serviço
  router.get("/service-orders", auth, deps.serviceOrderController.list);
  router.get("/service-orders/:id", auth, deps.serviceOrderController.getById);
  router.post(
    "/service-orders",
    auth,
    validateBody(createServiceOrderSchema),
    deps.serviceOrderController.create
  );
  router.patch(
    "/service-orders/:id/status",
    auth,
    validateBody(transitionServiceOrderSchema),
    deps.serviceOrderController.transitionStatus
  );
  router.post(
    "/service-orders/:id/comments",
    auth,
    validateBody(commentSchema),
    deps.serviceOrderController.addComment
  );
  router.delete("/service-orders/:id", auth, deps.serviceOrderController.remove);

  return router;
}
