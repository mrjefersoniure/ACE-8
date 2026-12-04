import crypto from "crypto";
import { User } from "../../domain/entities/User.js";
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from "../../domain/errors/DomainError.js";
import { IUserRepository } from "../../domain/repositories/IUserRepository.js";
import { AuthOutput, LoginInput, RegisterUserInput, UserOutput } from "../dtos/AuthDtos.js";
import { IPasswordHasher, ITokenService } from "../interfaces/SecurityInterfaces.js";

function toUserOutput(user: User): UserOutput {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    sector: user.sector,
    active: user.active,
    createdAt: user.createdAt,
  };
}

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  public async execute(input: RegisterUserInput): Promise<AuthOutput> {
    if (!input.password || input.password.length < 6) {
      throw new ValidationError("A senha deve ter ao menos 6 caracteres.");
    }

    const existing = await this.userRepository.findByEmail(input.email.trim().toLowerCase());
    if (existing) {
      throw new ConflictError("Já existe um usuário cadastrado com este e-mail.");
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = User.create({
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      sector: input.sector,
    });

    const saved = await this.userRepository.create(user);
    const token = this.tokenService.sign({
      userId: saved.id,
      email: saved.email,
      role: saved.role,
      name: saved.name,
    });

    return { token, user: toUserOutput(saved) };
  }
}

export class AuthenticateUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  public async execute(input: LoginInput): Promise<AuthOutput> {
    const user = await this.userRepository.findByEmail(input.email.trim().toLowerCase());
    if (!user || !user.active) {
      throw new UnauthorizedError("Credenciais inválidas.");
    }

    const valid = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Credenciais inválidas.");
    }

    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return { token, user: toUserOutput(user) };
  }
}

export class GetCurrentUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  public async execute(userId: string): Promise<UserOutput> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError("Usuário não encontrado.");
    }
    return toUserOutput(user);
  }
}
