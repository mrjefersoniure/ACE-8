import { ValidationError } from "../errors/DomainError.js";
import { Email } from "../value-objects/Email.js";

export type UserRole = "ADMIN" | "TECHNICIAN" | "COLLABORATOR";

const VALID_ROLES: readonly UserRole[] = ["ADMIN", "TECHNICIAN", "COLLABORATOR"];

export interface UserProps {
  id: string;
  name: string;
  email: Email;
  passwordHash: string;
  role: UserRole;
  sector?: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Entidade de Domínio User (DDD).
 */
export class User {
  private constructor(private props: UserProps) {}

  public static create(input: {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role?: string;
    sector?: string | null;
    active?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
  }): User {
    const trimmedName = input.name.trim();
    if (trimmedName.length < 2) {
      throw new ValidationError("Nome do usuário deve ter ao menos 2 caracteres.");
    }

    const role = (input.role?.toUpperCase() || "COLLABORATOR") as UserRole;
    if (!VALID_ROLES.includes(role)) {
      throw new ValidationError(`Perfil inválido: "${input.role}".`);
    }

    const now = new Date();
    return new User({
      id: input.id,
      name: trimmedName,
      email: Email.create(input.email),
      passwordHash: input.passwordHash,
      role,
      sector: input.sector ?? null,
      active: input.active ?? true,
      createdAt: input.createdAt ?? now,
      updatedAt: input.updatedAt ?? now,
    });
  }

  public get id(): string { return this.props.id; }
  public get name(): string { return this.props.name; }
  public get email(): string { return this.props.email.toString(); }
  public get passwordHash(): string { return this.props.passwordHash; }
  public get role(): UserRole { return this.props.role; }
  public get sector(): string | null { return this.props.sector ?? null; }
  public get active(): boolean { return this.props.active; }
  public get createdAt(): Date { return this.props.createdAt; }
  public get updatedAt(): Date { return this.props.updatedAt; }

  public canManageMaintenance(): boolean {
    return this.props.role === "ADMIN" || this.props.role === "TECHNICIAN";
  }

  public canApproveServiceOrder(): boolean {
    return this.props.role === "ADMIN";
  }
}
