import { NextRequest, NextResponse } from "next/server";

import { errorResponse, successResponse } from "@/lib/api-response";
import { getAuthPayload } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import type { ResolvedAuth } from "@/constants/types/auth.types";

type HandlerOptions = { status?: number };

type AuthedHandler<T> = (request: NextRequest, context: T, auth: ResolvedAuth) => Promise<unknown>;
type PublicHandler<T> = (request: NextRequest, context: T) => Promise<unknown>;

function toResponse(result: unknown, status: number): NextResponse {
  return result instanceof NextResponse ? result : successResponse(result, status);
}

// Wraps a route handler with the transport concerns every endpoint shares:
// database connection, authentication, response formatting and error mapping.
export function withAuth<T = unknown>(
  handler: AuthedHandler<T>,
  { status = 200, db = true }: HandlerOptions & { db?: boolean } = {},
) {
  return async (request: NextRequest, context?: T) => {
    try {
      if (db) {
        await connectToDatabase();
      }
      const auth = await getAuthPayload();
      return toResponse(await handler(request, context as T, auth), status);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

// Same as withAuth, for endpoints that do not require a session (login, sign-in
// start, rates). Set db: false when the handler does not touch the database.
export function withPublic<T = unknown>(
  handler: PublicHandler<T>,
  { status = 200, db = true }: HandlerOptions & { db?: boolean } = {},
) {
  return async (request: NextRequest, context?: T) => {
    try {
      if (db) {
        await connectToDatabase();
      }
      return toResponse(await handler(request, context as T), status);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
