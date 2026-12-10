const config = importModule("config");

module.exports = {
  getApiKey,
  ensureApiKey,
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
