# Free Google Sheet Live Sync + Instant WhatsApp Push Alerts

Connects **Latha Oil Mill's Book a Slot page** to a free **Google Sheet** so:
- Every customer's phone shares the **exact same non-overlapping live queue** (`LockService` prevents double-booking even on simultaneous clicks).
- **You receive an automatic WhatsApp push alert** on your phone every time a customer locks a slot (with Token, Window, Mill vs. Own Seeds, Weight, `10%` stone jaggery, separate Oil vs. Punnaku, `₹11/kg` extraction, Total ₹, Name, and Phone) — **plus backup Gmail alert** with a one-tap Cancel link.
- Optional **6:30 AM Daily Summary** pushed straight to your WhatsApp every morning.

---

## Step 1 — Create Your Google Sheet & Paste `Code.gs`
1. Go to https://sheets.new and name the sheet **`Latha Oil Mill Bookings`**.
2. Click **Extensions → Apps Script**.
3. Paste the entire contents of [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
4. Set `OWNER_EMAIL` (backup email + cancel link) and `OWNER_CANCEL_PIN` at the top of `Code.gs`.
5. Click **Save** (`Ctrl+S`).

## Step 2 — Turn On Automatic WhatsApp Push Alerts
Choose **either** method inside Apps Script → **Project Settings (gear icon) → Script Properties** *(keep keys in Script Properties — never in frontend website code!)*:

### Option A — Free CallMeBot (Fastest, 1 minute, no Business account)
1. Save CallMeBot's official contact on your phone and send the activation message shown on https://www.callmebot.com/blog/free-api-whatsapp-messages/ to receive your free **API key** on WhatsApp.
2. Add two Script Properties in Apps Script:
   - `CALLMEBOT_PHONE` = `918300863595` *(your WhatsApp number with country code, no `+`)*
   - `CALLMEBOT_APIKEY` = the numeric key sent to you on WhatsApp
3. Run `testWhatsAppAlert` once in the Apps Script editor to verify the ping arrives on your WhatsApp!

### Option B — Official Meta WhatsApp Cloud API (Business Grade)
1. From Meta Developers (WhatsApp Cloud API), copy your permanent token and Phone Number ID.
2. Add Script Properties in Apps Script:
   - `WA_CLOUD_TOKEN` = permanent access token
   - `WA_PHONE_ID` = Phone Number ID
   - `WA_OWNER_TO` = `918300863595` *(no `+`)*
   - `WA_TEMPLATE_NAME` = *(optional approved template name, recommended for notifications outside the 24-hour chat window)*

*(If both are set, Meta Cloud API is used automatically; otherwise CallMeBot sends the alert.)*

## Step 3 — Deploy & Connect to the Website
1. Click **Deploy → New deployment → Web app**.
2. Set **Execute as:** `Me`, **Who has access:** `Anyone`.
3. Copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
4. Paste it into `BOOKING_API_URL` in [`src/data/catalog.ts`](src/data/catalog.ts) (or set `VITE_BOOKING_API_URL` in your hosting `.env`) and run `npm run build`.

The status pill on `#/book-slot` automatically flips to **`Live Google Sheet Sync`**!

---

## Daily Zero-Effort Controls
- **Morning WhatsApp Summary (6–7 AM):** Apps Script → **Triggers** → Add Trigger → `sendDailySummary` → **Day timer → 6am to 7am**.
- **Cancel / Free a Slot:** Tap the **Cancel & Free Slot** link in your backup email, OR change `Status` to `CANCELLED` in the Google Sheet.
- **Pause Busy / Holiday Dates:** Open the **`Settings`** tab in the Sheet and add dates to `PAUSED_DATES` (e.g., `2026-12-28`) or set `MILL_STATUS` to `PAUSED`.
