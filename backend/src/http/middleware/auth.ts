import type { RequestHandler } from "express";
import type { TokenService } from "../../services/tokenService.js";
import type { AuthUser, Role } from "../../domain/types.js";
import { ForbiddenError, UnauthorizedError } from "../../domain/errors.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header. */
export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) throw new UnauthorizedError();
    req.user = tokens.verify(token);
    next();
  };
}

/** Requires the authenticated user to have the given role. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) throw new ForbiddenError();
    next();
  };
}

/** Narrowing helper for handlers that run after `authenticate`. */
export function currentUser(req: Express.Request): AuthUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
