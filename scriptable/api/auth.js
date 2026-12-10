// ─────────────────────────────────────────────────────────────────────────────
// api/auth.js
// Auth endpoint: me() returns {id, name, username, bucketId} for the current
// user. The share-sheet script uses it for the signed-in summary.
// ─────────────────────────────────────────────────────────────────────────────
const { request } = importModule("api/client");

module.exports = { me };

async function me() {
  return request("/auth/me");
}
