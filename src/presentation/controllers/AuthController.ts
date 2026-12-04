import { NextFunction, Request, Response } from "express";
import {
  AuthenticateUserUseCase,
  GetCurrentUserUseCase,
  RegisterUserUseCase,
} from "../../application/use-cases/AuthUseCases.js";
import { UnauthorizedError } from "../../domain/errors/DomainError.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";

/**
 * GRASP Controller para endpoints de autenticação.
 */
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly authenticateUser: AuthenticateUserUseCase,
    private readonly getCurrentUser: GetCurrentUserUseCase
  ) {}

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.registerUser.execute(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.authenticateUser.execute(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  public me = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const user = await this.getCurrentUser.execute(req.user.userId);
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  };
}
