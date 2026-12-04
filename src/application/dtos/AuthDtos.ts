export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  role?: string;
  sector?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UserOutput {
  id: string;
  name: string;
  email: string;
  role: string;
  sector: string | null;
  active: boolean;
  createdAt: Date;
}

export interface AuthOutput {
  token: string;
  user: UserOutput;
}
