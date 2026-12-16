import { withPublic } from "@/lib/api/handler";
import { setAuthCookie } from "@/lib/auth";
import authService from "@/services/auth.service";

export const POST = withPublic(async (request) => {
  const body = await request.json();

  const result = await authService.loginUser(body);

  // Cookie is a transport concern: the service owns validation and audit.
  await setAuthCookie(result.token);

  return result.user;
});
