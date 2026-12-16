import { withAuth } from "@/lib/api/handler";
import { assertCookieSession } from "@/lib/auth";
import { createApiKeySchema } from "@/lib/validators";
import apiKeyService from "@/services/api-key.service";

// API key management is cookie-session only: a key must never mint or revoke
// keys (that would let a leaked key escalate itself).
export const GET = withAuth(async (_request, _context, auth) => {
  assertCookieSession(auth);
  return apiKeyService.listKeys(auth.id);
});

export const POST = withAuth(
  async (request, _context, auth) => {
    assertCookieSession(auth);
    const body = await request.json().catch(() => ({}));
    const input = createApiKeySchema.parse(body);
    return apiKeyService.createKey(auth.id, input);
  },
  { status: 201 },
);
