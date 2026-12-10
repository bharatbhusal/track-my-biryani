import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";

import { AUTH_COOKIE } from "@/lib/constants";
import { env } from "@/config/env";
import { AppError } from "@/lib/errors";
import { AUTH_ERRORS, ERROR_CODES } from "@/constants/error-messages";
import type { ResolvedAuth } from "@/constants/types/auth.types";
import apiKeyService from "@/services/api-key.service";
import { signToken, verifyToken } from "@/lib/jwt";

export { signToken, verifyToken };

const COOKIE_MAX_AGE_THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE_THIRTY_DAYS,
    path: "/",
  });
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, "", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
}

// Accepts either an API key (Authorization: Bearer) or the browser session cookie.
// Both resolve to the same AuthUser shape, so every existing authorization check
// (bucket membership, ownership, personal-bucket rules) applies identically.
export async function getAuthPayload(): Promise<ResolvedAuth> {
  const headerStore = await headers();
  const authorization = headerStore.get("authorization");
  if (authorization) {
    const [scheme, value] = authorization.split(" ");
    if (scheme?.toLowerCase() === "bearer" && value) {
      return apiKeyService.resolveBearer(value.trim());
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) {
    throw new AppError(AUTH_ERRORS.AUTH_REQUIRED, 401, ERROR_CODES.UNAUTHORIZED);
  }

  return { ...verifyToken(token), method: "cookie" };
}

// Identity-management endpoints (credentials, linking, key management) must not
// be reachable with an API key, even though the owning user can reach them.
export function assertCookieSession(auth: ResolvedAuth): void {
  if (auth.method !== "cookie") {
    throw new AppError(AUTH_ERRORS.UNAUTHORIZED, 403, ERROR_CODES.UNAUTHORIZED);
  }
}
