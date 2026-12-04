import bcrypt from "bcryptjs";
import { IPasswordHasher } from "../../application/interfaces/SecurityInterfaces.js";

/**
 * Adapter (GoF) para hashing de senhas com bcryptjs.
 */
export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly rounds = 10) {}

  public async hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  public async compare(plain: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plain, hashed);
  }
}
