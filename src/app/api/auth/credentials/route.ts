import { withAuth } from "@/lib/api/handler";
import { assertCookieSession } from "@/lib/auth";
import authService from "@/services/auth.service";

export const PATCH = withAuth(async (request, _context, auth) => {
  // A leaked API key must not be able to change the account's identity.
  assertCookieSession(auth);
  const body = await request.json();

  return authService.updateCredentials(auth.id, body);
});
