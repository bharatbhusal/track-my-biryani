// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: cart-plus;
// ─────────────────────────────────────────────────────────────────────────────
// TMBAddExpense.js
// Called by a Shortcut that lives in the share sheet. The Shortcut extracts
// text from the shared image/PDF with iOS (Extract Text from Image / Get Text
// from PDF) and passes it here via the Scriptable "Run Script" action's
// Parameter field → args.shortcutParameter.
//
// This script then uses OpenRouter to turn that text into validated expense
// fields, maps the AI's category name to the bucket's category id, and creates
// the expense. No WebView and no on-device OCR are used.
//
// Accepted parameter: a string, or a dictionary { text, bucketId? }.
// ─────────────────────────────────────────────────────────────────────────────
const cfg = importModule("config");
const client = importModule("api/client");
const endpoints = importModule("api/endpoints");
const llm = importModule("lib/llm");
const entry = importModule("lib/expense-entry");

async function main() {
  try {
    await client.ensureSession();
    await runFromShortcut();
  } catch (error) {
    const message = String(error?.message || error);
    const additional = error && error.additional ? String(error.additional) : "";
    // Details go to the Shortcut output; the popup shows only the message.
    Script.setShortcutOutput(
      JSON.stringify({ ok: false, error: message, ...(additional ? { additional } : {}) }),
    );
    await showAlert("Could not add expense", message);
  } finally {
    // Required when invoked by Shortcuts: otherwise the shortcut waits.
    Script.complete();
  }
}

async function runFromShortcut() {
  const input = readShortcutInput();
  const query = args.queryParameters || {};

  const text = String(input.text || "").trim();
  if (!text) {
    await showAlert(
      "No text received",
      "Run this from the Shortcut that extracts text from the shared image or PDF.",
    );
    return;
  }

  // Bucket: dictionary > URL query > Keychain (TMBSetup) > error.
  // Used only when adding an expense; widgets use their own widget parameter.
  const bucketId = String(
    input.bucketId || query.bucketId || entry.readBucketId() || "",
  ).trim();
  if (!bucketId) {
    await showAlert(
      "Bucket required",
      "Run TMBSetup to set a bucket id, or pass { bucketId } from the Shortcut.",
    );
    return;
  }

  // Categories are scoped to that bucket; the AI may only choose from them.
  const categories = await endpoints.categories({ bucketId });
  const categoryNames = categories.map((category) => category.name);
  if (!categoryNames.length) {
    await showAlert("No categories", "Create a category in this bucket first.");
    return;
  }

  // AI extraction + validation (throws with a clear message on bad fields).
  const ai = await llm.extractExpenseFields({ text, categories: categoryNames });

  const category = categories.find(
    (item) => String(item.name).toLowerCase() === String(ai.category).toLowerCase(),
  );
  if (!category) throw new Error(`AI chose an unknown category: "${ai.category}".`);

  // Location is optional and never blocks the expense.
  const location = await entry.currentLocation();

  // userId comes from the API key on the server.
  const payload = {
    title: ai.title,
    amount: ai.amount,
    categoryId: category._id,
    bucketId,
    currency: cfg.CURRENCY || "INR",
    paidAt: (ai.paidAt || new Date()).toISOString(),
    images: [],
    ...(ai.note ? { notes: ai.note } : {}),
    ...(location ? { location } : {}),
  };

  const created = await entry.saveExpense(payload);

  const summary =
    `You sent ${ai.amount} ${payload.currency} for ${ai.title} on ` +
    `${formatDateTime(payload.paidAt)} under ${category.name}.`;

  Script.setShortcutOutput(
    JSON.stringify({ ok: true, expenseId: created?._id || null, summary }),
  );
  await showAlert("Expense added", summary);
}

function formatDateTime(iso) {
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const d = new Date(iso);
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]} ${d.getFullYear()}, ${hours}:${minutes} ${ampm}`;
}

// The Shortcut passes either plain text or a dictionary through the
// "Run Script" action's Parameter field.
function readShortcutInput() {
  const param = args.shortcutParameter;

  if (typeof param === "string") {
    // Also accept a JSON-encoded dictionary (e.g. if the Shortcut passes
    // {"text": "..."} as text instead of as a Dictionary object).
    const trimmed = param.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object" && (parsed.text || parsed.ocrText)) {
          return {
            text: String(parsed.text || parsed.ocrText),
            bucketId: String(parsed.bucketId || ""),
          };
        }
      } catch (e) {
        // not JSON — treat it as plain text
      }
    }
    return { text: param, bucketId: "" };
  }

  if (param && typeof param === "object" && !Array.isArray(param)) {
    return {
      text: String(param.text || param.ocrText || ""),
      bucketId: String(param.bucketId || ""),
    };
  }

  if (Array.isArray(param)) {
    return { text: param.map((item) => String(item)).join("\n"), bucketId: "" };
  }

  if (Array.isArray(args.plainTexts) && args.plainTexts.length) {
    return { text: String(args.plainTexts[0]), bucketId: "" };
  }

  return { text: "", bucketId: "" };
}

async function showAlert(title, message) {
  const alert = new Alert();
  alert.title = title;
  alert.message = message;
  alert.addAction("OK");
  await alert.presentAlert();
}

main();
