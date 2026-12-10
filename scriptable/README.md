# Scriptable Widgets — Track My Biryani

Scriptable iOS widgets for Track My Biryani. The widgets are a pure client:
they talk to the Track My Biryani API and render whatever the API returns, with
no data stored on the device. Login, cookies, requests, layout and formatting
live in the shared modules under `lib/` and `api/`; each widget script at the
top level is just a small file that fetches data and draws a `ListWidget`.

Six widget scripts ship:

- `expenses.js` — monthly spend vs projected
- `category-week.js` — this week's categories as a bar graph
- `recent-expenses.js` — latest expenses
- `daily-trend.js` — last 7 days of spend
- `bucket-summary.js` — one bucket's month at a glance
- `accessory.js` — a catch-all lock-screen accessory

## Prerequisites

- An iPhone with iOS 17 or later.
- The Scriptable app from the App Store (free).
- The Track My Biryani server running and reachable from the phone — the web
  app in the same Wi-Fi network for local development, or the public site.
- An API key from Track My Biryani (More → API keys → Generate).

## Install

1. Install Scriptable and open it once so it creates its folder in iCloud
   Drive.
2. Copy the whole `scriptable/` folder from this repo into
   `iCloud Drive > Scriptable/` (via the Files app on the iPhone, or the
   iCloud Drive folder on a Mac). The whole contents of this folder — the
   widget scripts, `config.js`, `lib/` and `api/` — must sit directly under
   `Scriptable/`:

   ```text
   Scriptable/
   ├── expenses.js
   ├── category-week.js
   ├── recent-expenses.js
   ├── daily-trend.js
   ├── bucket-summary.js
   ├── accessory.js
   ├── TMBSetup.js
   ├── config.js
   ├── lib/
   │   ├── bootstrap.js
   │   ├── components.js
   │   ├── date.js
   │   ├── debug.js
   │   ├── format.js
   │   ├── keychain.js
   │   ├── layout.js
   │   ├── money.js
   │   ├── theme.js
   │   └── _selfcheck.js
   └── api/
       ├── auth.js
       ├── client.js
       └── endpoints.js
   ```

   The widget scripts must sit at the top level: Scriptable only lists scripts
   stored directly in its folder, and hides subfolders. `lib/` and `api/` are
   imported by path and never shown in the app.

3. Scripts import each other with `importModule` paths like `api/client` and
   `lib/theme`, which resolve relative to the running script. Mirroring the
   tree above is what makes those imports work — do not flatten the folders.

## First run: API key

API keys are created in the Track My Biryani web app under **More → API keys**.
The full key is shown only once, so copy it immediately.

1. Run `TMBSetup` in the Scriptable app (not as a widget).
2. Paste the API key when prompted.
3. `TMBSetup` validates it against `/auth/me` and stores it in the iOS Keychain.
   Later widget runs use it silently.

To reset the key: run `TMBSetup` and choose **Remove stored key**, or set
`RESET_API_KEY: true` in `config.js`, run any script once, then set it back to
`false`.

Revoking the key in the web app takes effect immediately: the next widget run
shows a re-authentication message.

To test a script, open the Scriptable app, pick the script, and tap the play
button — the widget preview renders and any `DEBUG` logs print to the
Scriptable console.

## config.js reference

| Key                 | Default                                                                           | Meaning                                                                 | Notes                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `BASE_URL`          | `http://localhost:3200/api`                                                       | API base URL the widgets call                                           | For production change the value to `https://trackmybiryani.bharatbhusal.com/api` (also noted in a comment above the key). |
| `WEBSITE_URL`       | `http://localhost:3200`                                                           | Web app base URL, used to open the app from a widget                    | Production: `https://trackmybiryani.bharatbhusal.com`.                                                                    |
| `KEYS`              | `{ API_KEY: "tmb_api_key" }`                                                       | Keychain key name for the API key                                       | Leave alone unless you know what you're doing.                                                                            |
| `BUCKET_HEADER`     | `x-bucket-id`                                                                     | HTTP header that selects the bucket for a request                       | Sent only when a bucket id is supplied (bucket-summary).                                                                  |
| `RESET_API_KEY`     | `false`                                                                           | `true` deletes the stored API key on the next run so setup re-prompts   | Set to `true`, run a script once, set back to `false`.                                                                    |
| `DEBUG`             | `true`                                                                            | Prints request logs to the Scriptable console                           | Set `false` to silence.                                                                                                   |
| `REFRESH_MINUTES`   | `15`                                                                              | Widget refresh interval (`refreshAfterDate`)                            | iOS decides the actual refresh timing; this is the minimum.                                                               |
| `REQUEST_TIMEOUT`   | `15`                                                                              | Request timeout in seconds                                              |                                                                                                                           |

### A note on HTTP

The API client sets `allowInsecureRequest = true`, so plain-HTTP URLs work —
fine for widgets talking to your server on the home network. For anything
else, switch `BASE_URL` (and `WEBSITE_URL`) to the HTTPS production URLs.
Prefer HTTPS wherever possible.

## Adding widgets to the Home Screen

1. Long-press an empty area of the Home Screen until the icons jiggle.
2. Tap **Edit** (top-left), then **Add Widget**.
3. Search for **Scriptable** and tap it.
4. Pick a size, tap **Add Widget**, then **Done**.
5. Long-press the placed widget, tap **Edit Widget**, and set **Script** to the
   script you want.

Size guidance: small shows a single headline stat; medium fits a header plus a
few rows; large fits the full layout (and `extraLarge` on iPad); the
lock-screen accessory slots take the accessory scripts.

## Widget reference

| Script               | Shows                                                | Families                                         | Widget parameter               | Example                     |
| -------------------- | ---------------------------------------------------- | ------------------------------------------------ | ------------------------------ | --------------------------- |
| `expenses.js`        | Month spend total, per-day, month progress           | small, medium, large, accessory\*                | —                              | "₹31,127 · ₹1,004/day"      |
| `category-week.js`   | This week's categories by spend share as a bar graph | small, medium, large, accessory\*                | —                              | "Food ████████ 42%"         |
| `recent-expenses.js` | Latest 5 expenses with day labels                    | medium, large                                    | —                              | "🍜 Biryani ₹450 Yesterday" |
| `daily-trend.js`     | Last 7 days of spend                                 | medium, large, accessory\*                       | —                              | "7d ₹8,900"                 |
| `bucket-summary.js`  | One bucket's month total, per-day, month progress    | small, medium, large, extraLarge, accessory\*    | bucket id — empty for Personal | "Family ₹22,400"            |
| `accessory.js`       | Month total + spend per day, lock-screen style       | accessory\* only (inline, circular, rectangular) | —                              | "💸 ₹31,127 this month"     |

\* accessory = the lock-screen accessory families (inline, circular,
rectangular). `accessory.js` renders only in accessory slots and shows an
empty widget on the Home Screen — place it on the lock screen. The other
scripts draw a compact variant for accessory slots.

The emoji in the examples (🍜, 💸, …) are the app's own category and section
icons, which the widgets display in their headers.

## Widget parameter (bucket select)

On iOS 17+, **Edit Widget → Parameter** lets you pass a short text to a
widget. `bucket-summary.js` reads it as a bucket id: set it to a bucket's id
to show that bucket, or leave it empty for your Personal bucket.

Known bucket ids on the dev API (these are demo ids and change per
environment — find yours in the app, or from `GET /buckets` on your own
server):

| Bucket     | Id                         |
| ---------- | -------------------------- |
| Personal   | `6a70e131b98358f807176c20` |
| Family     | `6a70e479874174a3ceb7e673` |
| Goa        | `6a714e9fb2604800842eba66` |
| Nepal Trip | `6a714f15b2604800842eba72` |

## Troubleshooting

- **Nothing shows** — check the logs: `DEBUG: true` in `config.js` prints
  request logs to the Scriptable console (open the script in the app and run
  it). A failed request logs its path before the error widget renders.
- **"API key invalid or revoked"** — the key was revoked or is wrong. Create a
  new key in the web app and run `TMBSetup` again.
- **Widget can't reach the server** — `BASE_URL` is wrong, the server isn't on
  the same network, or iOS blocked the plain-HTTP request. Use the HTTPS
  production URL for anything outside your home network.
- **Stale data** — widgets refresh on `REFRESH_MINUTES` (15 minutes by
  default). iOS may defer the refresh; opening the Scriptable app and running
  the script forces one.
- **Accessory widget is blank** — some scripts are accessory-only and some are
  Home-Screen-only. `accessory.js` renders only in lock-screen slots; the
  others render nothing useful in a slot they don't support. Pick a script
  that matches the slot.
- **Error widget** — `bootstrap` renders an error widget with a short hint
  ("Check DEBUG logs. Run TMBSetup …"). Read the full message
  from the Scriptable console.

## Development notes

- `node lib/_selfcheck.js` (run from the `scriptable/` folder) verifies the
  pure libs — `money`, `date`, `format` — and prints `selfcheck OK`.
- `node --check <file>` syntax-checks any script.
- The theme system (`lib/theme`) uses `Color.dynamic(light, dark)` for every
  color, so widgets adapt to light/dark appearance automatically
  (`Device.isUsingDarkAppearance()` does not work in widgets).
- Widgets use a transparent background (`Color.clear()`); on iOS 17 widgets
  tint automatically in glass modes.
- Widgets build on `bootstrap.run()`: it ensures a session, calls your build
  function, sets `refreshAfterDate`, presents the widget in the app, and
  renders an error widget on failure. Widget scripts never touch
  `Script`, `Request`, cookies or login directly.
