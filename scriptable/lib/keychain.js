const config = importModule("config");

module.exports = {
  getApiKey,
  ensureApiKey,
  getLlmKey,
  setLlmKey,
  clearLlmKey,
  getBucketId,
  setBucketId,
  clearBucketId,
  clearAuth,
  resetKeyIfNeeded,
};

function getApiKey() {
  try {
    return Keychain.get(config.KEYS.API_KEY) || null;
  } catch (e) {
    return null;
  }
}

// Prompts for an API key in the Scriptable app. Widgets must never call this:
// an Alert cannot be presented from a widget run.
async function ensureApiKey() {
  const existing = getApiKey();
  if (existing) return existing;

  const alert = new Alert();
  alert.title = "Track My Biryani";
  alert.message = "Create an API key in the app (More → API keys) and paste it here.";
  alert.addTextField("API key");
  alert.addAction("Save");
  alert.addCancelAction("Cancel");
  const choice = await alert.present();
  if (choice === -1) throw new Error("API key required. Run TMBSetup.");

  const key = String(alert.textFieldValue(0) || "").trim();
  if (!key) throw new Error("API key required. Run TMBSetup.");

  Keychain.set(config.KEYS.API_KEY, key);
  return key;
}

// OpenRouter key for the optional AI extraction. Kept separate from the
// Track My Biryani key so a 401 never wipes the LLM credential.
function getLlmKey() {
  try {
    // Strip whitespace: a pasted key with a line break makes the
    // Authorization header malformed (OpenRouter reports "missing
    // authentication header").
    const value = String(Keychain.get(config.LLM.KEYCHAIN_KEY) || "").replace(/\s+/g, "");
    return value || null;
  } catch (e) {
    return null;
  }
}

function setLlmKey(key) {
  const value = String(key || "").replace(/\s+/g, "");
  if (value) Keychain.set(config.LLM.KEYCHAIN_KEY, value);
}

function clearLlmKey() {
  removeKey(config.LLM.KEYCHAIN_KEY);
}

// Default bucket for share-sheet runs. The share sheet cannot carry query
// parameters, so the bucket is persisted here during TMBSetup.
function getBucketId() {
  try {
    return Keychain.get(config.KEYS.BUCKET_ID) || null;
  } catch (e) {
    return null;
  }
}

function setBucketId(bucketId) {
  const value = String(bucketId || "").trim();
  if (value) Keychain.set(config.KEYS.BUCKET_ID, value);
}

function clearBucketId() {
  removeKey(config.KEYS.BUCKET_ID);
}

function clearAuth() {
  removeKey(config.KEYS.API_KEY);
}

function resetKeyIfNeeded() {
  if (config.RESET_API_KEY) {
    removeKey(config.KEYS.API_KEY);
  }
}

function removeKey(key) {
  try {
    Keychain.remove(key);
  } catch (e) {
    // key not present — nothing to remove
  }
}
