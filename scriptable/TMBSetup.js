// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: key;
// ─────────────────────────────────────────────────────────────────────────────
// TMBSetup.js
// Run this once in the Scriptable app (not as a widget). It stores:
//   - the Track My Biryani API key (app → More → API keys → Generate)
//   - an OpenRouter key for AI extraction (openrouter.ai → Keys)
// Both live in the iOS Keychain and are never written to config.js.
// The personal bucket from /auth/me is stored too; a bucketId passed by the
// Shortcut overrides it at runtime.
// ─────────────────────────────────────────────────────────────────────────────
const config = importModule("config");
const keychain = importModule("lib/keychain");
const client = importModule("api/client");

async function main() {
  keychain.resetKeyIfNeeded();

  const alert = new Alert();
  alert.title = "Track My Biryani setup";
  alert.message =
    "API key: app → More → API keys → Generate.\n" + "OpenRouter key: openrouter.ai → Keys.";
  alert.addSecureTextField("Track My Biryani API key");
  alert.addSecureTextField("OpenRouter key");
  alert.addAction("Save & test");
  alert.addDestructiveAction("Remove stored keys");
  alert.addCancelAction("Cancel");

  const choice = await alert.present();

  if (choice === -1) return;

  if (choice === 1) {
    keychain.clearAuth();
    keychain.clearLlmKey();
    keychain.clearBucketId();
    await showMessage("Removed", "The stored API and OpenRouter keys were removed.");
    return;
  }

  const key = String(alert.textFieldValue(0) || "").trim();
  const llmKey = String(alert.textFieldValue(1) || "").trim();

  if (!key) {
    await showMessage("Missing key", "Paste a Track My Biryani API key to continue.");
    return;
  }

  if (!llmKey && !keychain.getLlmKey()) {
    await showMessage(
      "Missing OpenRouter key",
      "AI extraction is required to add expenses. Create a key at openrouter.ai → Keys and paste it here.",
    );
    return;
  }

  // Store the API key temporarily so the shared client can test it.
  Keychain.set(config.KEYS.API_KEY, key);
  try {
    const me = await client.request("/auth/me");
    if (llmKey) keychain.setLlmKey(llmKey);
    // Personal bucket is the default for adding expenses. A Shortcut that
    // passes its own bucketId replaces it for that run.
    keychain.setBucketId(me.bucketId);
    await showMessage(
      "Connected",
      `Signed in as ${me.username}. AI extraction and the share-sheet script are ready.`,
    );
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
