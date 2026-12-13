import jwt, { type SignOptions } from "jsonwebtoken";
import type { AuthUser, Role } from "../domain/types.js";
import { UnauthorizedError } from "../domain/errors.js";

/** Issues and verifies signed JWTs carrying the user's id and role. */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: SignOptions["expiresIn"],
  ) {}

  sign(user: AuthUser): string {
    return jwt.sign({ role: user.role }, this.secret, {
      subject: String(user.id),
      expiresIn: this.expiresIn,
    });
  }

  verify(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.secret) as jwt.JwtPayload;
      return { id: Number(payload.sub), role: payload.role as Role };
    } catch {
      throw new UnauthorizedError("Invalid or expired token");
    }
  }
}
