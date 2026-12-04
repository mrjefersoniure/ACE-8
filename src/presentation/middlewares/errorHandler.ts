import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { DomainError } from "../../domain/errors/DomainError.js";

/**
 * Middleware centralizado de tratamento de erros (padroniza respostas HTTP da API RESTful).
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof DomainError) {
    res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Dados de entrada inválidos.",
      details: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  console.error("Erro interno não tratado:", err);
  res.status(500).json({
    error: "INTERNAL_SERVER_ERROR",
    message: "Erro interno do servidor.",
  });
}
