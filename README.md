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
   files wherever the code is identical, so one edit fixes both. Where the two differ, there are two ways it is written down:
   - **Switch inside one file** (already done for everything in `src/agent/`, `src/landlord/` and `src/caretaker/` and `src/tenant/`): the file holds both versions, and the build keeps the right one.

         //#if app            (in CSS: /*#if app*/)
         ...agency app only...
         //#else
         ...portal only...
         //#endif

     `#if portal` without an `#else` also works (HTML files use `<!--#if app-->`). The marker lines never reach the built file.
   - **A `.portal` twin file** (still the case in shared): `rf-finance.js` is used by the agency app and
     `rf-finance.portal.js` by the portal only. Check whether your change belongs in both.

## Everyday jobs

- **Change something that exists:** find the file, edit it, run `python3 build.py`.
- **Add something new:** create the file in the right folder, then add one line to `app.manifest` (and
  `portal.manifest` if the portal needs it) *where it should load*:
  `script   id=my-feature   finance/my-feature.js` (use `style` for CSS; `+ other/file.js` on the next line adds more files to the same tag).
- **Test the portal alone:** `python3 build.py --page portal` → `dist/portal.html`. `--all` builds every page.

## Worth tidying later (nothing is broken)

- 53 files still exist twice (app + `.portal`). The agent, landlord, caretaker and tenant portals are done; the same switch method can merge the shared ones, one portal at a time.
- Many files are later "layers" on earlier ones (`rf-smooth-final`, `rf-sheet-flat2`, `tp-pay-v3`…). Folding them into the
  base files would remove the order-dependence, but needs testing, so I left them as they were.
- A few big files are one large closure and could not be split by moving text alone:
  `assistant/ai-assistant.js`, `tenant-portal/rf-tenant-portal.js`, `reslate-bridge/rs-portals.js`, `caretaker/rf-ctunits.js`.
