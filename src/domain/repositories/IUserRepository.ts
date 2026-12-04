import { User } from "../entities/User.js";

/**
 * Porta de Repositório (SOLID DIP + ISP).
 */
export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(user: User): Promise<User>;
}
