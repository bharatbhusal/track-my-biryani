import { withAuth } from "@/lib/api/handler";
import { assertCookieSession } from "@/lib/auth";
import googleIdentityService from "@/services/google-identity.service";

export const POST = withAuth(async (_request, _context, auth) => {
  assertCookieSession(auth);
  return googleIdentityService.unlinkGoogle(auth.id);
});
