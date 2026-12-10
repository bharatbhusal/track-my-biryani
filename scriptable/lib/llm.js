// ─────────────────────────────────────────────────────────────────────────────
// lib/llm.js
// Structured extraction via OpenRouter (OpenAI-compatible chat API). This is
// required for adding an expense: there is no heuristic-only fallback.
//
// The model receives OCR text plus the bucket's category names and MUST reply
// with a single JSON object using exactly these keys:
//   title, amount, note, paidAt, category
//
// The API key is read from the iOS Keychain (set in TMBSetup). Models are
// discovered from OpenRouter's public catalog, sorted by context length
// ascending (one expense needs a tiny prompt, not a million-token model) and
// cached for 30 days. If the cached models stop working, the catalog is
// fetched again and the new list replaces the cache.
// ─────────────────────────────────────────────────────────────────────────────
const config = importModule("config");
const keychain = importModule("lib/keychain");

module.exports = { extractExpenseFields };

const CATALOG_URL = "https://openrouter.ai/api/v1/models";
const CACHE_KEY = "tmb_openrouter_models_cache";
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MODEL_LIMIT = 1;
const MAX_OCR_CHARS = 8000;
const ALLOWED_KEYS = ["title", "amount", "note", "paidAt", "category"];

const SYSTEM_PROMPT = [
  "You extract expense data from OCR text of receipts, invoices, or bills.",
  "The expense can be anything: food, shopping, transport, utilities, health, subscriptions, etc.",
  "Reply with ONLY a JSON object. No markdown, no code fences, no prose, no reasoning.",
  "The object must have exactly these keys and nothing else:",
  '  "title": string',
  '  "amount": number',
  '  "note": string',
  '  "paidAt": string|null',
  '  "category": string',
  "",
  "TITLE (max 120 chars):",
  "- Food/restaurant: one item → that dish; several items → the main/most expensive dish.",
  "- Add the meal when the items and time make it clear: Breakfast, Lunch, Dinner, Snacks.",
  '  e.g. "Lunch · Chicken Biryani", "Snacks · Masala Chai", "Dinner · Butter Chicken".',
  "- Meal heuristics: breakfast items (dosa/idli/pancake/upma/omelette) before 11:00 → Breakfast;",
  "  main courses 11:00-16:00 → Lunch; main courses after 16:00 → Dinner;",
  "  tea/coffee/sweets in the evening → Snacks. Snacks can come before or after dinner,",
  "  so prefer Dinner when a main course is also present.",
  '- Other expenses: merchant + short description, e.g. "Uber ride", "Electricity bill", "Amazon order".',
  "",
  "NOTE (max 400 chars):",
  "- Multi-item receipt: a compact breakdown plus bill number and GST, e.g.",
  '  "12 items · subtotal ₹1,250 · discount ₹50 · GST ₹180 · service ₹40 · bill #1234".',
  "- Include GSTIN, invoice/bill number, phone, or other useful reference when present.",
  '- Single item or non-food expense: short reference info, or "" if nothing useful.',
  "",
  "AMOUNT: the final payable total (Net Total / Grand Total), never a tax line or subtotal.",
  "",
  "PAIDAT: ISO 8601 with a timezone offset, exactly what the API expects:",
  '  "2026-12-10T14:03:33+05:30" or "2026-12-10T08:33:33Z".',
  "- An ambiguous receipt date (10-12-2026) is day-first (DD-MM-YYYY).",
  "- No usable date/time on the receipt: return null.",
  "",
  "CATEGORY: exactly one of the provided category names. Always pick the closest one.",
].join("\n");

async function extractExpenseFields({ text, categories }) {
  if (!keychain.getLlmKey()) {
    throw new Error("OpenRouter API key is missing. Run TMBSetup and add your key.");
  }

  const ocrText = String(text || "").slice(0, MAX_OCR_CHARS);
  if (!ocrText.trim()) {
    throw new Error("Nothing to send to the AI: no text was extracted.");
  }

  // One model only. The catalog is sorted by context length ascending, so
  // this is the smallest suitable free text model. If it fails, the error is
  // thrown as-is; there is no silent fallback to another model.
  const models = await discoverModels();
  const model = models[0];
  if (!model) throw new Error("No free text model is available on OpenRouter.");

  try {
    return await callModel(model, ocrText, categories || []);
  } catch (error) {
    // No retry in this run. Drop the cache so the next run re-discovers.
    clearModelCache();
    throw error;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Model discovery
// ─────────────────────────────────────────────────────────────────────────────
async function discoverModels() {
  const cached = readCache(false);
  if (cached) return cached;

  try {
    const models = await fetchCatalogModels();
    writeCache(models);
    return models;
  } catch (error) {
    // If discovery is temporarily unreachable, an old list is better than none.
    const stale = readCache(true);
    if (stale) return stale;
    throw error;
  }
}

async function fetchCatalogModels() {
  const req = new Request(CATALOG_URL);
  req.timeoutInterval = config.LLM.TIMEOUT || 45;
  const payload = await req.loadJSON();
  if (req.response.statusCode >= 400) {
    throw new Error(`OpenRouter catalog HTTP ${req.response.statusCode}`);
  }

  const catalog = Array.isArray(payload?.data) ? payload.data : [];
  const ranked = catalog
    .filter(isFreeTextChatModel)
    .map((model) => ({ model, rank: modelRank(model) }))
    .filter((entry) => entry.rank.context > 0)
    .sort(
      (a, b) =>
        // Mandatory reasoning can eat the whole budget and return null content.
        a.rank.mandatoryReasoning - b.rank.mandatoryReasoning ||
        // Prefer models that can enforce JSON output.
        a.rank.jsonSupport - b.rank.jsonSupport ||
        // Then the smallest context: one expense needs a tiny prompt.
        a.rank.context - b.rank.context,
    )
    .map((entry) => entry.model);

  const seen = {};
  const ids = [];
  for (const model of ranked) {
    if (seen[model.id]) continue;
    seen[model.id] = true;
    ids.push(model.id);
    if (ids.length >= MODEL_LIMIT) break;
  }

  if (!ids.length) throw new Error("No free text models in the OpenRouter catalog");
  return ids;
}

function modelRank(model) {
  const params = Array.isArray(model?.supported_parameters)
    ? model.supported_parameters
    : null;
  return {
    mandatoryReasoning: model?.reasoning?.mandatory === true ? 1 : 0,
    jsonSupport:
      !params || params.includes("response_format") || params.includes("structured_outputs")
        ? 0
        : 1,
    context: Number(model?.context_length) || 0,
  };
}

function isFreeTextChatModel(model) {
  const id = String(model?.id || "");
  const pricing = model?.pricing || {};
  const isFree =
    id.endsWith(":free") || (Number(pricing.prompt) === 0 && Number(pricing.completion) === 0);
  if (!isFree) return false;

  const outputs = model?.architecture?.output_modalities;
  if (Array.isArray(outputs) && !outputs.includes("text")) return false;

  const endpoints = model?.endpoints;
  if (Array.isArray(endpoints) && !endpoints.includes("/api/v1/chat/completions")) return false;

  return true;
}

function readCache(allowStale) {
  try {
    const raw = Keychain.get(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.models) || !parsed.models.length) return null;
    if (!allowStale && Date.now() - Number(parsed.at || 0) > CACHE_TTL_MS) return null;
    return parsed.models;
  } catch (e) {
    return null;
  }
}

function writeCache(models) {
  try {
    Keychain.set(CACHE_KEY, JSON.stringify({ at: Date.now(), models }));
  } catch (e) {
    // caching is best effort
  }
}

function clearModelCache() {
  try {
    Keychain.remove(CACHE_KEY);
  } catch (e) {
    // not present
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Chat call
// ─────────────────────────────────────────────────────────────────────────────
async function callModel(model, ocrText, categories) {
  const base = String(config.LLM.BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, "");
  const req = new Request(`${base}/chat/completions`);
  req.method = "POST";
  req.timeoutInterval = config.LLM.TIMEOUT || 45;
  req.headers = {
    Authorization: `Bearer ${keychain.getLlmKey()}`,
    "Content-Type": "application/json",
    "HTTP-Referer": "https://trackmybiryani.bharatbhusal.com",
    "X-Title": "Track My Biryani Scriptable",
  };
  req.body = JSON.stringify({
    model,
    temperature: 0,
    // Deliberately no max_tokens: free models are not billed per token, and a
    // reasoning model otherwise hits the cap while still thinking
    // (finish_reason "length", content null). The model's own limit applies.
    // We only want the final JSON. Unsupported parameters are ignored by
    // OpenRouter, so this is safe for models without reasoning/JSON mode.
    reasoning: { exclude: true, effort: "minimal" },
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(ocrText, categories) },
    ],
  });

  const payload = await req.loadJSON();
  const status = req.response.statusCode;
  if (status >= 400) {
    throw modelResponseError(payload?.error?.message || `HTTP ${status}`, JSON.stringify(payload));
  }

  const content = extractContent(payload);
  if (!content.trim()) {
    const choice = payload?.choices?.[0];
    const reason = choice?.finish_reason ? ` (finish_reason: ${choice.finish_reason})` : "";
    throw modelResponseError(
      `The model returned an empty response${reason}.`,
      JSON.stringify({
        model: payload?.model,
        choices: payload?.choices,
        usage: payload?.usage,
      }),
    );
  }

  try {
    return parseModelJson(content, categories);
  } catch (error) {
    // Attach the raw model output to validation errors too.
    if (error && !error.additional) error.additional = truncateContent(content);
    throw error;
  }
}

// OpenRouter normalizes to OpenAI's shape: choices[0].message.content is a
// string or null. Some providers return an array of content parts instead.
function extractContent(payload) {
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("");
  }
  return "";
}

function truncateContent(raw) {
  const value = String(raw || "");
  return value.length > 2000 ? value.slice(0, 2000) + "…" : value;
}

// Attaches what the model actually returned so the caller can surface it in
// the error response (Shortcuts output) instead of losing it.
function modelResponseError(message, raw) {
  const error = new Error(message);
  error.additional = truncateContent(raw);
  return error;
}

function buildUserPrompt(ocrText, categories) {
  return [
    `Device timezone offset: ${timezoneOffset()}`,
    `Category names: ${categories.length ? categories.join(", ") : "(none)"}`,
    "",
    "OCR text:",
    ocrText,
  ].join("\n");
}

// e.g. "+05:45". Used so paidAt can be emitted with the right offset.
function timezoneOffset() {
  const minutes = new Date().getTimezoneOffset(); // minutes behind UTC
  const sign = minutes <= 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation: every field is checked; a bad field rejects the model response
// with a message that is shown to the user.
// ─────────────────────────────────────────────────────────────────────────────
function parseModelJson(content, categories) {
  let value = String(content || "").trim();
  value = value.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");

  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch (e) {
    throw modelResponseError("Invalid JSON: the model did not return a JSON object.", value);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw modelResponseError("Invalid JSON: expected an object.", value);
  }

  const extra = Object.keys(parsed).filter((key) => !ALLOWED_KEYS.includes(key));
  if (extra.length) throw new Error(`Unexpected field(s): ${extra.join(", ")}.`);

  const missing = ALLOWED_KEYS.filter((key) => !(key in parsed));
  if (missing.length) throw new Error(`Missing field(s): ${missing.join(", ")}.`);

  if (typeof parsed.title !== "string" || !parsed.title.trim()) {
    throw new Error("Invalid title: expected a non-empty string.");
  }
  const title = parsed.title.trim();
  if (title.length > 120) throw new Error("Invalid title: maximum 120 characters.");

  const amount = typeof parsed.amount === "string" ? Number(parsed.amount) : parsed.amount;
  if (typeof amount !== "number" || !isFinite(amount) || amount < 0) {
    throw new Error("Invalid amount: expected a non-negative number.");
  }

  if (parsed.note != null && typeof parsed.note !== "string") {
    throw new Error("Invalid note: expected a string.");
  }
  const note = String(parsed.note || "").trim();
  if (note.length > 400) throw new Error("Invalid note: maximum 400 characters.");

  let paidAt = null;
  if (parsed.paidAt != null && parsed.paidAt !== "") {
    if (typeof parsed.paidAt !== "string") {
      throw new Error("Invalid paidAt: expected an ISO date string or null.");
    }
    const date = new Date(parsed.paidAt);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid paidAt: "${parsed.paidAt}" is not a valid date.`);
    }
    paidAt = date;
  }

  const category = typeof parsed.category === "string" ? parsed.category.trim() : "";
  const names = Array.isArray(categories) ? categories : [];
  if (!category) throw new Error("Invalid category: the model returned an empty category.");
  const known = names.find((name) => String(name).toLowerCase() === category.toLowerCase());
  if (names.length && !known) {
    throw new Error(
      `Invalid category "${category}": expected one of ${names.join(", ")}.`,
    );
  }

  return { title, amount, note, paidAt, category: known || category };
}
