import { withAuth } from "@/lib/api/handler";
import { assertCookieSession, clearAuthCookie } from "@/lib/auth";
import authService from "@/services/auth.service";

export const POST = withAuth(async (_request, _context, auth) => {
  assertCookieSession(auth);

  await clearAuthCookie();

  return authService.logoutUser(auth.id);
});
