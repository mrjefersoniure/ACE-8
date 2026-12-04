import { NextFunction, Request, Response } from "express";
import { ITokenService, TokenPayload } from "../../application/interfaces/SecurityInterfaces.js";
import { UnauthorizedError } from "../../domain/errors/DomainError.js";

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export function createAuthMiddleware(tokenService: ITokenService) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      next(new UnauthorizedError("Token de autenticação não fornecido."));
      return;
    }

    const token = authHeader.slice("Bearer ".length).trim();
    try {
      req.user = tokenService.verify(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
