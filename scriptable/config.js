// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: magic;
// ─────────────────────────────────────────────────────────────────────────────
// config.js — single source for API base, keys, and widget tuning.
// BASE_URL is prod; harness overrides to localhost for local testing.
// KEYS are Keychain slots for Scriptable secure storage.
// ─────────────────────────────────────────────────────────────────────────────
module.exports = {
  BASE_URL: "https://trackmybiryani.bharatbhusal.com/api",
  WEBSITE_URL: "https://trackmybiryani.bharatbhusal.com",
  KEYS: {
    API_KEY: "tmb_api_key",
    BUCKET_ID: "tmb_bucket_id",
  },
  CURRENCY: "INR",
  // AI extraction/classification via OpenRouter (OpenAI-compatible).
  // Required for adding an expense; the key is stored in the Keychain.
  LLM: {
    BASE_URL: "https://openrouter.ai/api/v1",
    // The key lives in the iOS Keychain, set via TMBSetup (never in this file).
    KEYCHAIN_KEY: "tmb_openrouter_key",
    TIMEOUT: 45, // seconds per model
  },
  RESET_API_KEY: false, // set true to force re-entering the API key
  DEBUG: true, // set false to silence logs
  REFRESH_MINUTES: 10, // widget refreshAfterDate
  REQUEST_TIMEOUT: 30, // seconds (AI calls can take a while)
};
