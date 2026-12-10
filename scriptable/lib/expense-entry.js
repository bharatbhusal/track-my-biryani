// ─────────────────────────────────────────────────────────────────────────────
// lib/expense-entry.js
// Helpers for the share-sheet expense flow: the persisted bucket id, the
// device location and the API call.
// ─────────────────────────────────────────────────────────────────────────────
const keychain = importModule("lib/keychain");
const endpoints = importModule("api/endpoints");

module.exports = {
  readBucketId,
  currentLocation,
  saveExpense,
};

function readBucketId() {
  return keychain.getBucketId() || "";
}

async function currentLocation() {
  try {
    const location = await Location.current();
    let address;
    try {
      const places = await Location.reverseGeocode(location.latitude, location.longitude);
      const first = places && places[0];
      if (first) {
        address = [first.name, first.locality, first.administrativeArea, first.country]
          .filter(Boolean)
          .join(", ");
      }
    } catch (e) {
      // geocoding is optional
    }
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      ...(address ? { address } : {}),
    };
  } catch (e) {
    return null;
  }
}

function saveExpense(payload) {
  return endpoints.createExpense(payload);
}
