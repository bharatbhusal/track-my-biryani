# Scriptable widgets & expense entry

Scriptable scripts for Track My Biryani: four widgets, a Shortcut-driven
"add expense" script, and shared libraries. Everything is a thin client over
the Track My Biryani API; no data is stored on the device except credentials in
the iOS Keychain.

## Files

```text
Scriptable/
├── expenses.js          # widget: monthly spend overview
├── budgets.js           # widget: budgets dashboard
├── overview.js          # widget: budget + daily spend
├── categories.js        # widget: category breakdown
├── TMBAddExpense.js     # Shortcut target: create an expense
├── TMBSetup.js          # one-time key setup
├── _selfcheck.js        # runs lib/_selfcheck in Scriptable
├── config.js            # settings (base URLs, Keychain slots, tuning)
├── api/
│   ├── auth.js          # /auth/me
│   ├── client.js        # Request wrapper, Bearer auth, 401 handling
│   ├── endpoints.js     # low-level API calls
│   └── widgets.js       # widget-level data composition
├── lib/
│   ├── bootstrap.js     # widget lifecycle
│   ├── date.js          # date/period helpers
│   ├── debug.js         # conditional logging
│   ├── expense-entry.js # bucket/location/API helpers
│   ├── format.js        # text/number formatting
│   ├── keychain.js      # API key, OpenRouter key, bucket id
│   ├── layout.js        # widget family helpers
│   ├── llm.js           # OpenRouter extraction
│   ├── money.js         # INR formatting
│   ├── theme.js         # colors + widget background
│   └── _selfcheck.js    # pure-lib checks (Node or Scriptable)
└── components/          # per-widget views (budgets/categories/expenses/overview)
```

The top-level scripts must sit directly in Scriptable's folder; Scriptable only
lists scripts at that level. `lib/`, `api/` and `components/` are imported by
path and are hidden from the app.

## Prerequisites

- iPhone with Scriptable.
- A Track My Biryani account and an API key (**More → API keys → Generate**).
- An OpenRouter key (**openrouter.ai → Keys**) for adding expenses with AI.

## Install

Copy the whole `scriptable/` folder into `iCloud Drive > Scriptable/`, keeping
the `lib/`, `api/` and `components/` subfolders. Scripts import each other with
`importModule("lib/…")`, so the tree must not be flattened.

## Setup

Run **`TMBSetup`** once in the Scriptable app and paste:

- your Track My Biryani API key,
- your OpenRouter key.

Both are stored in the iOS Keychain (never in `config.js`). The setup also stores
your personal bucket id. A Shortcut that passes its own `bucketId` overrides it
for that run.

To reset: run `TMBSetup` again and choose **Remove stored keys**, or set
`RESET_API_KEY: true` in `config.js` for the next run.

## Widgets

Add a Scriptable widget to the Home or Lock Screen and pick a script:

| Script | Shows |
| --- | --- |
| `expenses.js` | Month spend, per-day average, latest expenses |
| `budgets.js` | Bucket budget hero + category budgets |
| `overview.js` | Budget progress + per-day spend |
| `categories.js` | Category breakdown for the month |

Widgets read the bucket from the **widget parameter** (Edit Widget →
Parameter). Leave it empty to use your personal bucket.

## Adding an expense (Shortcut)

`TMBAddExpense.js` is called by a Shortcut, not run directly.

1. Shortcuts → **+**, name it (e.g. "Add expense").
2. Info (ⓘ) → enable **Show in Share Sheet**, accept **Images / PDFs / Files / URLs**.
3. Add **Extract Text from Image** (images, and PDFs on recent iOS) or
   **Get Text from PDF**.
4. Add **Run Script** (Scriptable), choose `TMBAddExpense`, and set its
   **Parameter** to the extracted text (long-press the field → pick the text
   variable). Enable **Run in App** so alerts can be shown.
5. Optional: pass a dictionary instead:
   `{ "text": <extracted text>, "bucketId": "<bucket id>" }`.

The script reads `args.shortcutParameter` as a string, a list, or that
dictionary, and falls back to `args.plainTexts[0]`.

## AI extraction

Each add-expense run calls OpenRouter once:

- The free text model with the smallest context window is chosen from
  OpenRouter's public catalog, ranked by: no mandatory reasoning, JSON output
  support, then smallest context.
- The choice is cached in the Keychain for 30 days.
- The model must return exactly
  `{ "title", "amount", "note", "paidAt", "category" }`; every field is
  validated. Invalid JSON or invalid fields are reported with the model's raw
  output in the `additional` field of the Shortcut output.
- The AI picks a category name; the script maps it to that bucket's category id.

Free models are rate limited by OpenRouter (20 requests/minute, 50/day, or
1,000/day after a one-time $10 credit purchase).

## config.js reference

| Key | Default | Meaning |
| --- | --- | --- |
| `BASE_URL` | production API | API base URL |
| `WEBSITE_URL` | production site | Opened when tapping a widget |
| `KEYS.API_KEY` | `tmb_api_key` | Keychain slot for the API key |
| `KEYS.BUCKET_ID` | `tmb_bucket_id` | Keychain slot for the add-expense bucket |
| `CURRENCY` | `INR` | Currency sent with new expenses |
| `LLM.BASE_URL` | OpenRouter | OpenAI-compatible endpoint |
| `LLM.KEYCHAIN_KEY` | `tmb_openrouter_key` | Keychain slot for the OpenRouter key |
| `LLM.TIMEOUT` | `45` | Seconds per model call |
| `RESET_API_KEY` | `false` | Clears the API key on the next run |
| `DEBUG` | `true` | Console logging |
| `REFRESH_MINUTES` | `10` | Widget refresh interval |
| `REQUEST_TIMEOUT` | `30` | HTTP timeout in seconds |

## Troubleshooting

- **"API key invalid or revoked"** — create a new key in the web app and run
  `TMBSetup` again.
- **"OpenRouter API key is missing"** — add it in `TMBSetup`.
- **"The model returned an empty response"** — the model spent its budget on
  reasoning. The script already prefers non-reasoning models; retry, or check
  the `additional` field in the Shortcut output.
- **Shortcut does nothing / blank** — make sure the Shortcut passes the text in
  the Run Script **Parameter** field and has **Run in App** enabled.
- **Widget is blank** — check `DEBUG` logs by running the script in the app.
- **Text hard to read on the Home Screen** — since iOS 26 the widgets use a
  translucent tinted background; accessory (Lock Screen) widgets stay clear.

## Development

```bash
node scriptable/lib/_selfcheck.js   # pure-lib checks
node --check scriptable/api/client.js
```

All files are plain ES2020 JavaScript; no build step.
