import { NextFunction, Response } from "express";
import {
  AddMaintenanceCommentUseCase,
  CreateMaintenanceRequestUseCase,
  DeleteMaintenanceRequestUseCase,
  GetMaintenanceMetricsUseCase,
  GetMaintenanceRequestByIdUseCase,
  ListMaintenanceRequestsUseCase,
  TransitionMaintenanceStatusUseCase,
} from "../../application/use-cases/MaintenanceUseCases.js";
import { UnauthorizedError } from "../../domain/errors/DomainError.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";

/**
 * GRASP Controller para endpoints de Solicitações de Manutenção.
 */
export class MaintenanceController {
  constructor(
    private readonly createUseCase: CreateMaintenanceRequestUseCase,
    private readonly listUseCase: ListMaintenanceRequestsUseCase,
    private readonly getByIdUseCase: GetMaintenanceRequestByIdUseCase,
    private readonly transitionStatusUseCase: TransitionMaintenanceStatusUseCase,
    private readonly addCommentUseCase: AddMaintenanceCommentUseCase,
    private readonly deleteUseCase: DeleteMaintenanceRequestUseCase,
    private readonly metricsUseCase: GetMaintenanceMetricsUseCase
  ) {}

  public list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { status, priority, unit } = req.query;
      const items = await this.listUseCase.execute({
        status: typeof status === "string" ? status : undefined,
        priority: typeof priority === "string" ? priority : undefined,
        unit: typeof unit === "string" ? unit : undefined,
      });
      res.status(200).json(items);
    } catch (error) {
      next(error);
    }
  };

  public metrics = async (_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.metricsUseCase.execute();
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  };

  public getById = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const item = await this.getByIdUseCase.execute(String(req.params.id));
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  };

  public create = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const created = await this.createUseCase.execute({
        ...req.body,
        requesterId: req.user.userId,
      });
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  };

  public transitionStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const updated = await this.transitionStatusUseCase.execute({
        id: String(req.params.id),
        status: req.body.status,
        cancelReason: req.body.cancelReason,
        actorRole: req.user.role,
      });
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  public addComment = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const comment = await this.addCommentUseCase.execute({
        maintenanceRequestId: String(req.params.id),
        userId: req.user.userId,
        comment: req.body.comment,
      });
      res.status(201).json(comment);
    } catch (error) {
      next(error);
    }
  };

  public remove = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      await this.deleteUseCase.execute(String(req.params.id), req.user.role);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
}
