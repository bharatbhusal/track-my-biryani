// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: key;
// ─────────────────────────────────────────────────────────────────────────────
// TMBSetup.js
// Run this once in the Scriptable app (not as a widget). It stores an API key
// created in the Track My Biryani web app under More → API keys.
// ─────────────────────────────────────────────────────────────────────────────
const config = importModule("config");
const keychain = importModule("lib/keychain");
const client = importModule("api/client");

async function main() {
  keychain.resetKeyIfNeeded();

  const alert = new Alert();
  alert.title = "Track My Biryani setup";
  alert.message = "Paste an API key from the app: More → API keys → Generate.";
  alert.addTextField("API key");
  alert.addAction("Save & test");
  alert.addDestructiveAction("Remove stored key");
  alert.addCancelAction("Cancel");

  const choice = await alert.present();

  if (choice === -1) return;

  if (choice === 1) {
    keychain.clearAuth();
    await showMessage("Removed", "The stored API key was removed.");
    return;
  }

  const key = String(alert.textFieldValue(0) || "").trim();
  if (!key) {
    await showMessage("Missing key", "Paste an API key to continue.");
    return;
  }

  // Store temporarily so the shared client can test it.
  Keychain.set(config.KEYS.API_KEY, key);
  try {
    const me = await client.request("/auth/me");
    await showMessage("Connected", `Signed in as ${me.username}. Widgets are ready.`);
  } catch (e) {
    keychain.clearAuth();
    await showMessage("Could not connect", String(e.message || e));
  }
}

async function showMessage(title, message) {
  const alert = new Alert();
  alert.title = title;
  alert.message = message;
  alert.addAction("OK");
  await alert.present();
}

main();
