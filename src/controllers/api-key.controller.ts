import { NextRequest } from "next/server";

import { assertCookieSession, getAuthPayload } from "@/lib/auth";
import { createApiKeySchema } from "@/lib/validators";
import apiKeyService from "@/services/api-key.service";

// API key management is cookie-session only: a key must never mint or revoke
// keys (that would let a leaked key escalate itself).
async function listApiKeys() {
  const auth = await getAuthPayload();
  assertCookieSession(auth);
  return apiKeyService.listKeys(auth.id);
}

async function createApiKey(request: NextRequest) {
  const auth = await getAuthPayload();
  assertCookieSession(auth);
  const body = await request.json().catch(() => ({}));
  const input = createApiKeySchema.parse(body);
  return apiKeyService.createKey(auth.id, input);
}

async function revokeApiKey(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthPayload();
  assertCookieSession(auth);
  const { id } = await context.params;
  return apiKeyService.revokeKey(auth.id, id);
}

const apiKeyController = {
  listApiKeys,
  createApiKey,
  revokeApiKey,
};

export default apiKeyController;
