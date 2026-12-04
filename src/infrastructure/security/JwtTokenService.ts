import jwt from "jsonwebtoken";
import { ITokenService, TokenPayload } from "../../application/interfaces/SecurityInterfaces.js";
import { UnauthorizedError } from "../../domain/errors/DomainError.js";

/**
 * Adapter (GoF) para geração e validação de tokens JWT.
 */
export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: jwt.SignOptions["expiresIn"] = "8h"
  ) {}

  public sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  public verify(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.secret) as TokenPayload;
    } catch {
      throw new UnauthorizedError("Token inválido ou expirado.");
    }
  }
}
