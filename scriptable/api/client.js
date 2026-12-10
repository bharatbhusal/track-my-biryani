// ─────────────────────────────────────────────────────────────────────────────
// api/client.js
// Low-level HTTP: wraps Scriptable Request, sends the API key, handles 401,
// JSON body, and ApiError throwing. All higher layers (endpoints/widgets)
// go through `request(path, {method, body})` and get `payload.data` back.
// ─────────────────────────────────────────────────────────────────────────────
const cfg = importModule("config");
const keychain = importModule("lib/keychain");

class ApiError extends Error {
  constructor(message, code, status, additional) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    if (additional) this.additional = additional;
  }
}

async function request(path, { method = "GET", body } = {}) {
  const req = new Request(cfg.BASE_URL + path);
  req.method = method;
  req.timeoutInterval = cfg.REQUEST_TIMEOUT;
  req.allowInsecureRequest = true;
  const key = keychain.getApiKey();
  if (key) req.headers = { Authorization: `Bearer ${key}` };
  if (body !== undefined && body !== null) {
    req.headers = { ...(req.headers || {}), "Content-Type": "application/json" };
    req.body = JSON.stringify(body);
  }
  const payload = await req.loadJSON();
  const statusCode = req.response.statusCode;
  if (statusCode === 401) {
    // Key was revoked, expired, or is invalid. Never auto-retry.
    keychain.clearAuth();
    throw new ApiError(
      "API key invalid or revoked. Create a new key in the app and run TMBSetup.",
      "AUTH_REQUIRED",
      401,
    );
  }
  if (statusCode >= 400) {
    throw new ApiError(
      payload?.error?.message ?? "Request failed",
      payload?.error?.code,
      statusCode,
      payload ? JSON.stringify(payload) : "",
    );
  }
  return payload.data;
}

async function ensureSession() {
  if (keychain.getApiKey()) return;
  if (config.runsInWidget) {
    throw new ApiError("No API key. Run TMBSetup in the Scriptable app.", "AUTH_REQUIRED");
  }
  await keychain.ensureApiKey();
}

module.exports = { request, ensureSession };
