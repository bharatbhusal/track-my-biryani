// Reserved for future granular permissions. An API key without scopes has the
// same access as its owning user.
export const API_KEY_SCOPES = ["read", "create", "update", "delete"] as const;

export const MAX_ACTIVE_API_KEYS = 5;

export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];

export type ApiKeySummary = {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt?: string;
  expiresAt?: string;
  revokedAt?: string;
};

export type CreateApiKeyPayload = {
  name: string;
};

export type CreateApiKeyResult = {
  key: string;
  apiKey: ApiKeySummary;
};
