import { Router } from "express";
import type { AuthService } from "../../services/authService.js";
import { loginSchema, parse, registerSchema } from "../validation.js";

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post("/register", (req, res) => {
    res.status(201).json(auth.register(parse(registerSchema, req.body)));
  });

  router.post("/login", (req, res) => {
    res.json(auth.login(parse(loginSchema, req.body)));
  });

  return router;
}
