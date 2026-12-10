import jwt from "jsonwebtoken";

import { getJwtSecret } from "@/config/env";
import { AUTH_ERRORS, ERROR_CODES } from "@/constants/error-messages";
import { AppError } from "@/lib/errors";
import { AuthUser } from "@/constants/types/auth.types";

// Kept free of database/server-only imports: middleware (proxy.ts) bundles this.

export function signToken(payload: AuthUser): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: "30d",
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    return jwt.verify(token, getJwtSecret()) as AuthUser;
  } catch {
    throw new AppError(AUTH_ERRORS.TOKEN_EXPIRED, 401, ERROR_CODES.UNAUTHORIZED);
  }
}
