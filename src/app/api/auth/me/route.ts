import { withAuth } from "@/lib/api/handler";
import userService from "@/services/user.service";

export const GET = withAuth(async (_request, _context, auth) => {
  return userService.getCurrentUser(auth.id);
});
