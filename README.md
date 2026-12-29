# Latha Oil Mill Website

A modern, animated editorial website for **Latha Oil Mill** with **no booking process on the home page** — clicking **Book a Slot** opens the dedicated live-pressing booking page (`#/book-slot`).

## Live Booking Page Rules (`#/book-slot`)

- **Eligible Seeds Only:** Groundnut (3 varieties: Classic Bold, Java Heritage, Organic Naatu — Raw or Roasted), Raw Sesame (3 varieties: Black, White, Normal — no roasted sesame, **10% stone jaggery** required), and Coconut Copra. *(Mahua & Neem are removed from the Book a Slot page.)*
- **Two Separate Service Boxes:**
  1. **Buy Seeds from Latha Mill + Extract** (`Seed Cost + ₹11/kg extraction`)
  2. **Bring My Own Seeds — Extraction Only (`₹11/kg`)** for Groundnut, Sesame, or Coconut (`Seed Cost ₹0 + ₹11/kg extraction`)
- **Separated Oil & Punnaku Outputs:** Pure Oil and Punnaku (Oil Cake) are tracked, estimated, and packed completely separately on the summary, token pass, and WhatsApp message.
- **Quantity & Minimum Time:** `15 kg – 500 kg`, **17 min per 15 kg**, **₹11/kg extraction charge**, optional parallel run across both presses for `≥ 50 kg`.
- **Conflict-Free Sequential Slot Queue:** (`src/utils/scheduler.ts`, persisted in `localStorage` or Google Sheets):
  - Two independent presses (`Oil Press #1` & `Oil Press #2`), `09:30 AM – 06:00 PM`.
  - Automatic **10-minute cleaning buffer** after every booking so batches never mix or interrupt each other.
  - Overlapping slots are locked automatically with exact conflict reason; exact post-buffer handoff times are offered as **Next in queue**.
  - Live visual timeline bar shows booked slots, 10-min cleaning gaps, and the user's real-time candidate window.
- **Bring Your Own Steel Vessel:** Shown as an **info reminder only** (no discount or container fee).

## Editable Config

Edit [`src/data/catalog.ts`](src/data/catalog.ts) for rates, contact info, WhatsApp number, operating hours, and cleaning buffer.
