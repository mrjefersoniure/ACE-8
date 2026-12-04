import { NextFunction, Response } from "express";
import {
  AddServiceOrderCommentUseCase,
  CreateServiceOrderUseCase,
  DeleteServiceOrderUseCase,
  GetServiceOrderByIdUseCase,
  ListServiceOrdersUseCase,
  TransitionServiceOrderStatusUseCase,
} from "../../application/use-cases/ServiceOrderUseCases.js";
import { UnauthorizedError } from "../../domain/errors/DomainError.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";

/**
 * GRASP Controller para endpoints de Ordens de Serviço.
 */
export class ServiceOrderController {
  constructor(
    private readonly createUseCase: CreateServiceOrderUseCase,
    private readonly listUseCase: ListServiceOrdersUseCase,
    private readonly getByIdUseCase: GetServiceOrderByIdUseCase,
    private readonly transitionStatusUseCase: TransitionServiceOrderStatusUseCase,
    private readonly addCommentUseCase: AddServiceOrderCommentUseCase,
    private readonly deleteUseCase: DeleteServiceOrderUseCase
  ) {}

  public list = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { paymentStatus, unit, maintenanceRequestId } = req.query;
      const items = await this.listUseCase.execute({
        paymentStatus: typeof paymentStatus === "string" ? paymentStatus : undefined,
        unit: typeof unit === "string" ? unit : undefined,
        maintenanceRequestId:
          typeof maintenanceRequestId === "string" ? maintenanceRequestId : undefined,
      });
      res.status(200).json(items);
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
        paymentStatus: req.body.paymentStatus,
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
        serviceOrderId: String(req.params.id),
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
