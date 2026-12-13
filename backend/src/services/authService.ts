import bcrypt from "bcryptjs";
import type { UserRepository } from "../repositories/userRepository.js";
import type { PublicUser, User } from "../domain/types.js";
import type { Clock } from "./clock.js";
import type { TokenService } from "./tokenService.js";
import { ConflictError, UnauthorizedError } from "../domain/errors.js";

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const BCRYPT_ROUNDS = 10;

export const toPublicUser = ({ id, name, email, role }: User): PublicUser => ({ id, name, email, role });

/** Registration and login use cases. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  register(input: { name: string; email: string; password: string }): AuthResult {
    if (this.users.findByEmail(input.email)) {
      throw new ConflictError("This email is already registered");
    }
    const user = this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: bcrypt.hashSync(input.password, BCRYPT_ROUNDS),
      role: "user", // public registration can never create an admin
      createdAt: this.clock.now().toISOString(),
    });
    return this.issue(user);
  }

  login(input: { email: string; password: string }): AuthResult {
    const user = this.users.findByEmail(input.email);
    // Same error for unknown email and wrong password: no account enumeration.
    if (!user || !bcrypt.compareSync(input.password, user.passwordHash)) {
      throw new UnauthorizedError("Invalid email or password");
    }
    return this.issue(user);
  }

  private issue(user: User): AuthResult {
    return { token: this.tokens.sign(user), user: toPublicUser(user) };
  }
}
