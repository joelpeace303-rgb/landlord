# RentFlow – source

The app used to be one 3.7 MB HTML file with 338 stacked `<style>`/`<script>` blocks, plus a compressed
copy of the portal and two Reslate pages hidden inside it as text. This folder is the **same app broken into
small files**. `build.py` glues them back into the single file you deploy.

    python3 build.py          # writes dist/RentFlow.html  (deploy this one file, exactly as before)

No installs needed, just Python 3. **Never edit `dist/` by hand**, it is overwritten on every build.
The rebuilt file was checked against your original: identical, except the embedded portal is re-compressed
(it decompresses to exactly the same bytes).

## Where things live: one folder per portal

    src/
      agent/       the agency staff portal: landlords tab, earnings, payouts, agency expenses, agent overview/finance/profile
      landlord/    the landlord portal: landlord views, landlord expenses, landlord drill-down, demo data
      caretaker/   the caretaker portal: units, caretaker expenses + approvals, move-in/out, permissions
      tenant/      the tenant portal: tenant dashboard, payments, messages, calendar, tenant theme (tp-*, rf-tp-*)
      shared/      code every portal uses (see below)
      pages/       the recipes (manifests) that say which files load, in which order

`shared/` holds: `boot/` (runs first), `core/` (base CSS + the main script, numbered sections), `auth/` (sign in, invites, Supabase),
`assistant/` (AI chat + voice), `finance/`, `properties/`, `settings/`, `navigation/`, `theme-and-motion/`, `risk/`,
`tenant-cards/` (tenant popups and cards shown to agents/landlords), `markup/` (HTML skeleton), `reslate/` and `reslate-bridge/`
(how the portals are opened and the Reslate screens), `misc/`.

Inside each portal folder the old feature sub-folders are kept (for example `agent/finance/rf-payout-dd.js`) so related files stay together.
Files were placed by name and by what they do. A few (for example payouts, collections) serve more than one role, so if you find one in
the wrong portal, just move it and update its path in the manifest, nothing else depends on the folder.

Finding something: `grep -rl "someFunction" src/`

## The two rules that matter

1. **Order matters.** Later CSS overrides earlier CSS, and many scripts wrap functions defined earlier.
   The order is the order of lines in the `.manifest` file, not the file names or folders.
2. **Agency app vs portal.** The portal is a second copy of the app. Both manifests point at the *same*
   files wherever the code is identical, so one edit fixes both. Where the two differ, the file holds both
   versions side by side, and the build keeps the right one for each page:

       //#if app            (in CSS: /*#if app*/     in HTML: <!--#if app-->)
       ...agency app only...
       //#else
       ...portal only...
       //#endif

   `#if portal` without an `#else` also works. The marker lines never reach the built file. Search a file for
   `#if` to see exactly where the app and portal differ. A file with **`.portal`** in its name is used by the
   portal only and has no app twin.

## Everyday jobs

- **Change something that exists:** find the file, edit it, run `python3 build.py`.
- **Add something new:** create the file in the right folder, then add one line to `app.manifest` (and
  `portal.manifest` if the portal needs it) *where it should load*:
  `script   id=my-feature   finance/my-feature.js` (use `style` for CSS; `+ other/file.js` on the next line adds more files to the same tag).
- **Test the portal alone:** `python3 build.py --page portal` → `dist/portal.html`. `--all` builds every page.

## Worth tidying later (nothing is broken)

- 3 files still exist as an app + `.portal` pair, on purpose: `shared/reslate/rs-tw-prebuilt` (two different generated Tailwind builds), `shared/reslate/markup/end` and `shared/theme-and-motion/rf-smooth-final`. They are not worth merging.
- Many files are later "layers" on earlier ones (`rf-smooth-final`, `rf-sheet-flat2`, `tp-pay-v3`…). Folding them into the
  base files would remove the order-dependence, but needs testing, so I left them as they were.
- A few big files are one large closure and could not be split by moving text alone:
  `assistant/ai-assistant.js`, `tenant-portal/rf-tenant-portal.js`, `reslate-bridge/rs-portals.js`, `caretaker/rf-ctunits.js`.

## Developer setup: credentials live only in Cloudflare (Workers > landlord > Settings > Variables and Secrets)

Agencies, landlords and caretakers never enter keys. Set these once as **secrets**:

| Secret | What |
|---|---|
| `AT_API_KEY`, `AT_USERNAME`, `AT_SENDER_ID` | Africa's Talking SMS (username `sandbox` for testing) |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` | Safaricom Daraja app |
| `MPESA_ENV` | `sandbox` or `live` |
| `MPESA_CALLBACK_KEY` | any long random text; guards the Safaricom callback link |
| `SUPABASE_SERVICE_KEY` | Supabase secret key, used only by the Worker to record payments |
| `GROQ_API_KEY` | AI assistant |

Safaricom calls `https://<site>/api/mpesa-callback?k=<MPESA_CALLBACK_KEY>` automatically; no registration is needed for STK push.

### Go-live checklist (developer)
1. Add the secrets above. Set `MPESA_CALLBACK_KEY` to a long secret you choose; the tools below use it as `?k=`.
2. `https://<site>/api/setup-status?k=KEY` shows which secrets are still missing and whether Safaricom accepts the Daraja keys.
3. `https://<site>/api/mpesa-setup?k=KEY` registers the Paybill callbacks (once per shortcode / environment).
4. Sandbox only: `https://<site>/api/mpesa-simulate?k=KEY&acct=A1-KAM&amount=500` pretends a tenant paid the Paybill.
5. `https://<site>/api/reminders-run?k=KEY` shows who would get a reminder now (dry run, sends nothing). Reminders go out by themselves every 30 minutes between 08:00 and 17:30 Nairobi time, at most one per tenant per day.
How it works: tenants pay the Paybill with their account number; Safaricom calls `/api/mpesa-c2b`, which adds the payment to the tenant's balance and logs it. Duplicate receipts are ignored.
