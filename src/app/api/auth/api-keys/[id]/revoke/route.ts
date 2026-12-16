import { withAuth } from "@/lib/api/handler";
import { assertCookieSession } from "@/lib/auth";
import apiKeyService from "@/services/api-key.service";

export const POST = withAuth(
  async (_request, context: { params: Promise<{ id: string }> }, auth) => {
    assertCookieSession(auth);
    const { id } = await context.params;
    return apiKeyService.revokeKey(auth.id, id);
  },
);
