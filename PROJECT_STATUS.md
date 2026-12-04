# PROJECT_STATUS — Alon (Phase 3, Pass 5.6 — Cloudflare Pages Migration)

The application version remains v0.3.4. The admin pass label is Phase 3, Pass 5.6.

## Cloudflare deployment

- Production is configured for `https://alon.pixelvantage.online`. The studio link points to `https://pixelvantage.online/`. No hardcoded Netlify URLs remain in runtime source. Review the live CMS separately for old links or image URLs.
- The Netlify audit found no Functions, Netlify SDK, or runtime hosting dependencies to port. The old root Netlify build configuration and unused placeholder page were removed. The existing dependency manifests remain unchanged because every direct dependency has a consumer or is used by the build toolchain.
- The build emits HTML with route-specific canonicals, descriptions and Open Graph metadata, plus `robots.txt` and `sitemap.xml`. Pages static routing handles known public pages. The native SPA fallback handles admin recovery, dynamic artist profiles and client not-found routes. Admin routes use no-index and no-store headers. Dynamic artist profile URLs are kept out of indexing for this release.
- The old-host redirect kit is isolated under `deployment/netlify-redirect`. It starts with forced temporary redirects, preserves nested routes, and sends the old Founding 100 URL directly to the Founding Artists page. After a verified cutover, convert the temporary codes to permanent redirects. Keep the old hostname active and retain the previous Netlify deployment for rollback.

## Database, environment and credentials

- No new migration. The app expects 001–014. Use the existing Supabase project and apply only migrations that have not already run. All SQL migration files are unchanged, including RLS. Production authentication and Storage continue to use the existing project.
- The two Vite values are the Supabase project URL and a browser-safe publishable or legacy anon key. The former example contained a public project URL and publishable key. The distributed example now uses placeholders. The build rejects a privileged key type and omits configuration values from error messages. No server-side secrets are needed by Pages.
- The source package excludes `.env` variants, `node_modules`, and `dist`, and retains `.env.example`. A pattern-based scan found no private keys, Supabase secret keys, service-role JWTs, or common access token patterns in the packaged files. The scan covers the package, so the host dashboards, repository history, and live database were outside its scope.

## Checks and open items

- Passed clean `npm ci`, `npm run build` using dummy public configuration, and `tsc --noEmit --noUnusedLocals`. No lint script or linter config is present. Vite reported a bundle-size advisory.
- Confirmed the build fails safely with missing config or a secret-key fixture, including a non-default build mode.
- Wrangler Pages local emulation passed the public metadata, hard-refresh paths, admin and artist headers, legacy redirect and query forwarding, font loading, robots and sitemap checks. Its local process needed a loopback-only interface shim because this workspace blocks Node network-interface enumeration.
- Cloudflare deployment, DNS, live Supabase authentication and feature verification, and the Netlify redirect are pending. README contains the verification checklist, recovery allowlist settings and rollback steps. No production host was changed. Phase 4 has not started.

---

# PROJECT_STATUS — Alon (Phase 3, Pass 5.5 — Direct Artist Support)

The application version remains v0.3.4. The admin pass label is Phase 3, Pass 5.5.

## Public and admin workflows

- Approved, non-archived artists with public listing enabled have a profile at `/artists/:artistId`. The Founding Artists directory links to these profiles and also shows the Support Artist button when at least one method is available.
- The button opens a dialog with the artist's message and only verified, enabled methods. Payment links show their destination hostname and open the provider separately. The dialog explains that funds go directly to the artist through the chosen provider, provider fees may apply, and Alon charges no commission.
- Under **Admin → Artist Applications** or **Founding Artists**, expand an approved artist and open **Support and Monetization**. Save a method for review, record a private reference for artist authorization, confirm the recipient and provider eligibility, then **Verify method** and **Enable**. Disable or remove any method from the same panel. Any saved edit to a method clears verification and disables publication. An older review cannot approve a newly edited destination.
- QR images can be uploaded as PNG, JPG or WebP up to 3 MB. The browser decodes and re-encodes the image as PNG, dropping its metadata. The database checks the PNG signature, dimensions and bounds. Reviewers must inspect the public receiving QR in the correct provider and confirm the recipient. Image validation does not establish ownership of the payment account.
- PayPal, Ko-fi and Buy Me a Coffee must use supported public receiving or profile URLs on the respective service. Other HTTPS support links require administrator review of the actual destination. Review the final destination after any external redirects, and avoid payment links or QR images showing unrelated personal information. The app collects no passwords, PINs, card data or identity documents for this feature.
- Admin-only activity records cover method creation, editing, verification, enable/disable, removal and support-message changes. They omit payout URLs, QR data and authorization notes. Public queries expose only information needed for a listed artist's approved methods.

## Provider eligibility

Review the artist’s eligibility and intended use against the provider’s current requirements before approval. Ko-fi requires users to be 18 or older. PayPal’s Philippine agreement requires individual account holders to be at least 18 or the age of majority. GCash and Maya document their own account and guardian requirements. Buy Me a Coffee lists Philippine payouts subject to payout eligibility. Only use an account that the selected provider permits for that artist and use case.

- [GCash verification requirements](https://help.gcash.com/hc/en-us/articles/900000948786-Accepted-IDs-for-GCash-verification)
- [Maya Wallet terms](https://www.maya.ph/terms-and-conditions)
- [PayPal Philippines user agreement](https://www.paypal.com/ph/legalhub/paypal/useragreement-full)
- [Ko-fi Terms](https://more.ko-fi.com/terms)
- [Buy Me a Coffee payout availability](https://help.buymeacoffee.com/en/articles/6258038-supported-countries-for-payouts-on-buy-me-a-coffee)

## Database and deployment

1. Apply `supabase/migrations/014_artist_support.sql` after migration 013 and before deploying this build. For a fresh project, apply migrations 001–014 in order.
2. Deploy using the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Review an artist's authorized details in admin and confirm the resulting button and methods in a signed-out browser. No seed methods are installed.
3. The new tables are keyed by artist application ID. Future artist accounts can map authorized users to these same profile IDs and submit edits through an ownership-checked process. Approval and public disclosure can continue using the separate review state. Phase 4 account functionality has not started.

Direct artist support does not read or write fundraising contributions, campaign allocations, supporter subscriptions, platform revenue, or streaming royalties. The app does not process payments, maintain balances, or receive payment confirmation. Existing artist and fundraising records are unchanged.

## Verification

- Passed the Vite production build with placeholder backend configuration and TypeScript checks including `--noUnusedLocals`. Vite reported a bundle-size advisory.
- Applied migrations 001–014 in a local PostgreSQL-compatible instance with Supabase auth and storage stubs. Checked non-admin denial, private and archived profiles, QR and URL rejection, approval and enablement, stale review protection, edit invalidation and audit records.
- Passed mobile Chromium checks with a mocked backend for the directory, public profile, support dialog, QR and link display, and removal of the button when methods are unavailable.
- Live Supabase verification and real provider payments were outside these checks.

---

# PROJECT_STATUS — Alon (Phase 3, Pass 5.4 — Legal and Privacy Infrastructure)

The application version remains v0.3.4. The admin pass label is Phase 3, Pass 5.4.

## Public content and inbox

| Page | Route | Admin |
| --- | --- | --- |
| FAQ | `/faq` | Website Content for page copy and date. FAQ for dated entries, draft/published status and entry history. |
| Privacy Policy | `/privacy` | Website Content → Privacy Policy |
| Terms of Use | `/terms` | Website Content → Terms of Use |
| Cookie Policy | `/cookies` | Website Content → Cookie Policy |
| Copyright and Takedown Policy | `/copyright` | Website Content → Copyright and Takedown Policy |
| Contact and Support | `/contact` | Website Content → Contact and Support page, plus the contact details in Pages and footer |

- Website Content uses the existing private draft, publish and revision workflow. Use **Load review draft** to begin from the suggested policy text. It stays in the editor until explicitly saved or published. Effective dates are shown once set. Existing published documents, FAQ entries, footer overrides and inquiry records are retained. FAQ entry drafts use the existing FAQ status. Moving an already-public entry back to draft removes it from public view. The FAQ history can restore earlier values.
- The footer links to these pages and includes a permanent **Cookie Settings** control. Copyright reports capture the work, location, authority and good-faith statement. Privacy requests open the contact form with its privacy category selected. Both are handled in **Admin → Inquiries**, including category filters. Submission details stay private, and messages are reviewed manually.

## Consent and storage inventory

- The banner gives Accept all, Reject all optional cookies and Customize preferences equal styling. Necessary storage stays active. The functional, analytics and marketing categories start disabled. Choices are browser-local and expire after 180 days. Updates to the published Cookie Policy rotate the consent version and request a fresh choice. The footer controls allow withdrawal at any time.
- The only active optional collection is attribution on the artist application and listener waitlist forms. Without analytics permission, the source and campaign fields are sent as null. Withdrawal stops future collection. It does not alter earlier form records. Functional and marketing categories currently have no active integrations.
- First-party browser storage consists of `alon_cookie_preferences`, Supabase's project-specific admin auth state, and `g_<form>` cooldown timestamps. No first-party cookies or analytics SDK are set by the app. An ordinary browser may cache static assets.
- Inter, Sora and Fraunces are served locally with their font licenses. The previous unconditional AdSense loader is removed. PayPal and social/music services are outbound destinations. Some content images can be loaded from editor-supplied external URLs. Those hosts and deployment providers may log technical requests, and external destinations have their own storage policies. Verify deployment-level headers, CDN features, custom embeds and vendor settings before describing the production environment.

## Professional review before publication

- Confirm the legal identity and contact details of the operator or personal information controller, privacy contact designation, processing bases, vendor relationships and hosting regions, retention and deletion schedule, and procedures for minors, data-subject requests and breach response. The draft intentionally leaves unverified retention periods and operator details unclaimed.
- Review artist permissions, takedown and restoration decisions, notice handling, evidence retention, and voluntary contribution or refund terms with a Philippine legal professional. The copyright form is an internal reporting channel. Review the current facts before enabling streaming, subscriptions or paid products.
- References used for draft preparation include the [Data Privacy Act, RA 10173](https://privacy.gov.ph/Data-Privacy-Act/), the [NPC Guidelines on Consent](https://privacy.gov.ph/wp-content/uploads/2023/11/NPC-Circular-No.-2023-04_Guidelines-on-Consent_07Nov2023.pdf), the [Intellectual Property Code, RA 8293](https://lawphil.net/statutes/repacts/ra1997/ra_8293_1997.html), its [amendments in RA 10372](https://lawphil.net/statutes/repacts/ra2013/ra_10372_2013.html), and [IPOPHL’s official reporting guidance](https://www.ipophil.gov.ph/intellectual-property-rights-enforcement-office-ieo/).

## Database and deployment

1. Apply `supabase/migrations/013_legal_privacy.sql` after migration 012 and before deploying this build. For a fresh project, apply migrations 001–013 in order.
2. Deploy using the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The migration enables the consent version, adds FAQ effective dates and private history, and extends the existing inquiries table and throttle. It does not seed policy copy or replace existing records.
3. In **Admin → Website Content**, review and update each working policy draft, set its effective date, and publish the reviewed version. Check consent choices in a signed-out browser and submit test privacy and copyright requests to confirm the production inbox receives them.

## Verification

- Passed the production Vite build with placeholder backend configuration and TypeScript checks including `--noUnusedLocals`. Vite reported a bundle-size advisory.
- Applied migrations 001–013 in a local PostgreSQL-compatible instance with Supabase auth and storage stubs. Checked preservation, private drafts and history, consent version changes, effective dates, inquiry validation and rate limits, and public read restrictions.
- Passed mobile Chromium checks against the built site with a mocked backend. Confirmed equally styled first-visit actions, all optional categories off initially, persistence, analytics opt-in, withdrawal, a new prompt on version changes, both submission payloads and no Google requests. Production Supabase and publishing reviewed legal text remain pending.

---

# PROJECT_STATUS — Alon (Phase 3, Pass 5.3 — Founding Artists)

The application version remains v0.3.4. The admin pass label is Phase 3, Pass 5.3.

## Founding Artists

- The public directory is at `/founding-artists`. The old URL redirects there through Netlify and the SPA router. The fixed target and progress bars have been replaced by the actual count of approved, non-archived founding artists and bands. Search covers artist name, genre, biography and label, with genre and artist type filters.
- Directory profiles show approved artists with public listing enabled. Admins can enter a profile picture URL, display name, genre, biography, record label and HTTPS music or social links from **Admin → Founding Artists** or from an approved application. Publish a profile after confirming the artist’s permission. The aggregate count can include artists whose profiles are private. The public response excludes application emails, notes, referral data and consent flags.
- The founding period defaults to manual closure at public launch. Admins can instead set a future date and time in Philippine time, confirm the official launch, or verify a configured platform milestone. Launch and milestone closures use administrator confirmation. Milestone closure requires a recorded verification note, such as the report or result reviewed.
- A newly approved artist receives founding status if their original application was submitted before the cutoff, even if staff review it later. The ordinary artist application switch still controls intake after closure. Existing designations and earlier approval decisions are retained. Closing the period or archiving, waitlisting or rejecting a record preserves its designation. Publication still requires current approval and an active record.
- Admins can grant or remove founding status as a correction with a reason. Corrections and milestone settings are recorded in **Admin → Activity**, and an explicit removal survives reapproval. Published legacy CMS copy and links are translated on read so original stored values and revisions are retained.

## Database and deployment

1. Apply `supabase/migrations/012_founding_artists.sql` after migration 011 and before deploying this build. Run 001–012 in order for a fresh project.
2. Deploy with the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Confirm the milestone in **Admin → Founding Artists**. Expand approved artists to review their public profiles, add available portraits and affiliations, and confirm which profiles can be listed. Verify the directory and legacy redirect in a signed-out tab.

Migration 012 removes the cap trigger and adds the qualification rule, optional public profile overrides and audited correction functions. It performs no updates to existing applications or saved CMS copy and adds no demo artists.

## Verification

- Passed the production Vite build with placeholder configuration and TypeScript checks including `--noUnusedLocals`. Vite reported a bundle size advisory.
- Applied migrations 001–012 to a local PostgreSQL-compatible instance with Supabase auth and storage stubs. Verified preservation of legacy designations, approvals beyond 100, manual and scheduled closure, launch confirmation, required verification evidence, late review of eligible entries, timestamp protection, audited corrections, and public profile privacy.
- Live Supabase deployment and signed-in browser verification remain pending.

---

# PROJECT_STATUS — Alon (Phase 3, Pass 5.2 — CMS Restoration)

The application version remains v0.3.4. The admin pass label is Phase 3, Pass 5.2.

## Cause and changes

- The Support page already read `support_headline` and `support_description` from `site_settings`. Website Content only exposed the separate `support_home_*` fields for the homepage and Fundraising only exposed the shared PayPal link and page toggle. Website Content now exposes the existing Support page keys and adds subtitle, image, contribution button label and supplemental campaign instructions.
- Website Content manages page headings and introductions, homepage block visibility and order, and ordered navigation and footer links using the existing `site_settings` source. Homepage groups that share a layout move together. Social links, images, announcements, FAQ items, business content, roadmap entries and release notes retain their existing editors and data. Form labels, consent copy and contribution verification notices remain part of their existing page templates.
- Website Content uses the existing rich-text renderer for previews. It saves private per-admin drafts, publishes changed settings atomically, checks for concurrent edits and shows the 20 latest publications. Load previous values to review and republish them. Blank fields use public fallback copy. Images and campaign records continue to publish through their individual editors.
- Fundraising adds optional start and end dates, public planned allocation descriptions and allocation percentages based on the campaign target. Actual expense descriptions and receipt references stay in the admin ledger. Date bounds are inclusive in Philippine time. Active, non-archived campaigns within the dates appear on Support and in homepage totals. Blank dates preserve existing campaign visibility.
- The database rejects new increases that would push planned allocations past the campaign target and rejects target reductions below current planned totals. Existing over-allocations remain visible and can be reduced. Progress uses verified, nonduplicate PHP contributions assigned to that campaign. Refunds, unassigned payments and pending entries are excluded by the existing totals function.

## Database and deployment

1. On a database already at migration 010, apply `supabase/migrations/011_cms_restoration.sql` once before deploying this app. For a fresh project, run migrations 001 through 011 in order.
2. Deploy with the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables.
3. In the deployed admin, open **Website Content → Support Alon page**, preview a draft, publish it, and inspect `/support` in a signed-out tab. Check **Fundraising** for the existing campaigns, assigned contributions and budgets.

Migration 011 adds private draft and revision tables, optional campaign dates and an optional budget description. It adds no seed content and performs no backfill, deletion or contribution reassignment. Existing authentication and financial RLS policies still apply.

## Verification

- Passed `npm ci`, `npm run build` with placeholder build configuration, and TypeScript's `--noUnusedLocals` check. Vite reported a bundle size advisory.
- Applied migrations 001–011 to a local PostgreSQL-compatible instance with Supabase auth and storage schema stubs. Verified existing settings survived migration, drafts remained private, stale publication rolled back, revision history captured prior values, planned allocation caps worked, and public totals excluded pending, unassigned and out-of-schedule campaign amounts.
- Ran focused renderer checks for formatting, escaped markup, URL filtering, homepage ordering and amount helpers.
- Live Supabase deployment and signed-in browser verification remain pending. Phase 4 has not started.

---

# PROJECT_STATUS — Alon (Phase 3, Pass 5.1 — Platform Consolidation)
Version label: still v0.3.4 (`APP_VERSION` unchanged; `APP_PASS` now "Phase 3, Pass 5.1"). Only subpass 5.1 is done; other Pass 5 subpasses are not started.

## Verification (what was and was not run)
- PASSED: `npx tsc --noEmit` (strict) and `npx tsc --noEmit --noUnusedLocals` — no errors, no unused imports/locals.
- NOT RUN: `vite build`. The uploaded `node_modules` came from Windows (no Linux rollup/esbuild binaries) and the sandbox had no network. Run `npm ci && npm run build` on your machine/Netlify.
- NOT RUN: anything against Supabase; no click-through. No database changes were made in this pass (no new migration).
- Dependencies: all 5 runtime deps are still imported; nothing was left unused, so `package.json` and the lockfile are unchanged.

## Removed (code deleted, not hidden)
- Investor CRM, Investor Relations page content, public `/investors`, investor inquiry form.
- Creative Services: public `/services`, admin page, "Creative services" option in the contact form (old inquiries keep their category).
- Employee/team management: Company and Team admin, team grid, company description blocks.
- Advanced accounting: Finance overview, Revenue, Expenses, Reports; sponsor payment records and "post to ledger".
- Sponsorship package management: admin page and public package list (Sponsorship inquiries kept, see below).
- Corporate press: `/press` and Press and Media admin.
- Newsletter: public `/newsletter` (subscribe/unsubscribe) and subscriber admin.
- Dashboard "Business development" block (replaced by two counts: new partnership / sponsorship inquiries).
- Old URLs redirect: `/roadmap`, `/changelog` → `/development-updates`; `/investors` → `/contact`; `/services`, `/press`, `/newsletter` → `/`; removed `/admin/*` paths → `/admin` (`/admin/roadmap` and `/admin/changelog` → Development Updates).
- Archive: `alon-removed-code-P3P5.1` (delivered separately; has its own README; no credentials or rows).

## Kept
Artist applications, Founding 100, label partnerships (CRM + public page + partner directory), sponsorship inquiries (CRM, public page and form), fundraising (campaigns, contributions, budgets, transparency), CMS (Website Content, Images, Announcements, FAQ, Social Media), waitlist, contact inquiries, authentication, activity log and all RLS/security.

## Changed
- Public nav: For Artists, For Listeners, Founding 100, Development Updates, FAQ (+ Support Alon button). Footer: those, About, Support, Partnerships, Sponsorships.
- Admin sidebar: Overview (Dashboard, Activity Log) · Website (Content, Images, Announcements, Development Updates, FAQ, Social Media) · Community (Artist Applications, Founding Artists, Waitlist, Contact Inquiries) · Partnerships (Label Partnerships, Partner Directory, Sponsorship Inquiries) · Fundraising · Settings. Page-content editors for partnerships/sponsorships are linked from their CRM pages.
- Homepage: 10 sections → 6: Why Alon + Mission · Artists + Listeners · Founding 100 · Philosophy + Support · Development Updates · Studio + Community. All existing editable content keys, `show_*` toggles, image slots and anchors (`#why`, `#mission`, `#artists`, `#listeners`, `#philosophy`, `#support`, `#roadmap`, `#behind`, `#community`) still work.
- Development Updates: public `/development-updates` (roadmap lanes + release notes) and Admin → Development Updates (Roadmap / Changelog tabs). Same tables (`roadmap_items`, `changelog_entries`); homepage shows roadmap plus the 3 latest releases.

## Preserved / left in the database on purpose
All tables, rows, RPCs and migrations 001–010 are untouched: `investors`, `biz_notes`, `finance_transactions`, `sponsorship_packages`, `sponsorship_payments`, `team_members`, `newsletter_subscribers`, `services`, and the `site_blocks` rows for investors/press/company.
Follow-up for Phase 4 (security) — these now have no UI but remain reachable by anon: RPCs `submit_investor_inquiry`, `newsletter_subscribe`, `newsletter_unsubscribe`; public SELECT policies on `services`, `sponsorship_packages`, `team_members`, `site_blocks`. Consider revoking/disabling them in a new migration once you are sure the data is no longer needed.

## Decisions to confirm
- Sponsorship inquiries (CRM, page, form) were kept because only "package management" and accounting were listed for removal; sponsor payment records are no longer editable.
- The simple public newsletter sign-up was removed along with subscriber admin (collecting emails with no admin view made no sense).
- `.env` and `.env.example` in the uploaded zip both contain the live Supabase URL and publishable key; `.env` was left out of the delivered zip, and `.env.example` should be changed to placeholders.
- `src/pages/Stub.tsx` is unreferenced (pre-existing) and was left alone.

---
# PROJECT_STATUS — Alon (Phase 3, Pass 4 — v0.3.4)
Version history: v0.2.4 = Phase 2 complete; v0.3.4 = Phase 3 Passes 1-4 (this release). Older sections below are kept as history.

## ⚠ NOT build-tested, NOT run against Supabase, NOT click-tested
The build sandbox had no npm/network. Only a TypeScript syntax parse (no TS1xxx errors) was possible; a full type-check was NOT possible (no node_modules). Run `npm i && npm run build`, fix any type errors, then run migrations 008 → 009 → 010 in order and click through every new page. Nothing below has been executed.

## Phase 3 — what was written
- **008_investors.sql**: `site_blocks` (admin-editable sections for investors/partnerships/sponsorships/press/company; public sees published only), `investors` CRM (admin-only RLS, anon revoked), `biz_notes` (private communication history for investors/partners/sponsors), `biz_audit()` activity-log trigger (skips anonymous inserts), `biz_throttle()` (3/hour per email, 20/min global), RPC `submit_investor_inquiry`.
- **009_partnerships_sponsorships.sql**: `partners.category` (existing rows kept, public RLS unchanged: confirmed + visible + published), `partnership_prospects`, `sponsorship_packages` (public: published; price optional = quotation), `sponsors` (proposed / contracted / invoiced amounts; none are revenue), `sponsorship_payments` (actual money), RPCs `submit_partnership_inquiry`, `submit_sponsorship_inquiry`.
- **010_finance_comms.sql**: `finance_transactions` (revenue/expense categories enforced by CHECK; amount/currency/date validated), `finance_guard()` + unique `sponsorship_payment_id` (a received sponsorship payment can be posted to the ledger once, amount/currency must match), `team_members` (no private contact fields), `newsletter_subscribers` (unique lower(email), consent, status) + RPCs `newsletter_subscribe`/`newsletter_unsubscribe`, `admin_business_overview()`, draft changelog entry + draft roadmap item for v0.3.4.
- **Public**: `/investors` (sections, team, pitch-deck link only if admin publishes it, inquiry form with separate pitch-deck request checkbox, clear "not a securities offer / not a donation" notices), `/partnerships` (sections, confirmed directory by category, inquiry form), `/sponsorships` (sections, published packages, inquiry form), `/press`, `/newsletter` (subscribe with consent + unsubscribe by email). Footer links added.
- **Admin** (sidebar regrouped as requested): Investor Relations (page content + pitch deck link), Investor CRM (pipeline statuses, add/edit, archive/restore, search/filter, follow-ups, interests, indicative amounts by currency, notes/communication log, private doc refs, CSV, overview cards), Partnerships (CRM, agreement status/ref, dates, create draft public listing, page content), Sponsorships (CRM, payments, post-to-ledger, 4 amount types shown separately, deliverables, renewal), Sponsorship Packages, Company and Team, Press and Media, Newsletter Subscribers (+CSV), Finance (Overview, Revenue, Expenses, Reports with date range, monthly summary, breakdowns, CSV). Main dashboard extended (new inquiries, follow-ups, monthly operating revenue/expenses, subscribers, recent business activity).
- **Integrity rules**: fundraising contributions/campaign expenses are never copied to the ledger; Finance shows fundraising (via existing `admin_campaign_totals`) in a separate panel; investor amounts are indicative only and never appear as revenue; currencies are never combined; only `completed` ledger rows are counted; reports labelled unaudited management figures.

## Known gaps / not done
- Pitch deck is a URL/reference (no file upload to storage); keep the document in a private place and publish its link only if you want it public. Investors receive it manually on request.
- Private document/receipt/agreement fields are text references only (no private file storage bucket).
- Sidebar "Fundraising" is one entry (existing page covers campaigns, contributions, budgets, transparency); not split into four routes.
- Partner `description` limit raised to 600 chars in DB; the existing Crud list UI is otherwise unchanged.
- Newsletter unsubscribe is by typing the email (no token link, no email is sent by the system). No bulk email.
- Finance totals are computed in the browser from up to 5,000 rows per query.
- Public submissions rely on DB throttling + honeypot/time guard (same as contact form); no Netlify-function rate limiting.
- Activity logging for business tables is by DB trigger (ids only); CSV exports and note changes are logged from the client.
- Phase 4 and 5 not started.

# PROJECT_STATUS — Alon (Phase 2, Pass 4 — v0.2.4)
Version history note: Passes 6+7 were released as v0.1.7 (Phase 1 complete); v0.2.1 = Phase 2 Pass 1 (fundraising consolidation); v0.2.4 = Phase 2 Passes 1-4 financial work below. Older headings below are labelled "Earlier".

## ⚠ NOT build-tested, NOT run against Supabase (syntax-level check only). Run `npm i && npm run build`, then `supabase/migrations/007_financial_integrity.sql`.
## Phase 2 (code written, untested)
- Integrity: contribution `status` (pending/verified/rejected/refunded; old `verified` boolean kept in sync by trigger). Normalized `ref_norm` + partial UNIQUE index (case/space-insensitive). Historical duplicates are FLAGGED (`is_duplicate`), never deleted or edited, excluded from totals, shown in admin with an Unflag action; migration logs how many were flagged. One campaign per contribution (single `campaign_id`); campaign money must be PHP; NOT VALID range/date checks on amounts and dates (old rows untouched); expense category must belong to the same campaign (trigger); budget categories can't move campaigns.
- Calculations (single SQL source `_campaign_totals`): gross = verified, non-duplicate PHP contributions; net = gross − fees; remaining = net − paid expenses (can go negative, never capped); progress = gross ÷ target (bar width is capped visually, % text is not).
- Budgets/expenses: editable categories and planned amounts, editable expenses with date and private receipt reference, planned vs actual with over/(under), uncategorized row, totals.
- Public: `campaigns_public()` returns aggregates only (title, description, cover, status, target, gross, fees, net, expenses, remaining, budget by category). Homepage progress = active campaigns only (`support_progress()`); the old `support_show_progress` setting is no longer used. Shared PayPal link and ALON-XXXXXX reference codes unchanged.
- Admin Fundraising: campaign/date filters, summary cards (gross, fees, net, expenses, remaining, pending, active/inactive/archived), per-campaign table with CSV (contributions + expenses), status/campaign/duplicate filters on contributions, filtered CSV export.
- Security/audit: anon has no direct privileges on financial tables; admin-only RLS retained; `admin_campaign_totals` checks `is_admin()`; internal totals function not callable by public. DB triggers log contribution status/campaign/amount/duplicate-flag changes and expense add/update/delete (ids and amounts only).
## Known gaps
- Refunded contributions' PayPal fees are not counted in totals (per spec: net = gross − fees of counted contributions).
- Non-PHP contributions are recorded but never counted toward campaigns.
- Contributions made before the campaign model that remain unassigned are not shown on the homepage; assign them to a campaign to include them.

## Earlier: Alon (Phase 2, Pass 1 — v0.2.1, Fundraising consolidation)

## ⚠ NOT build-tested, NOT run against Supabase (syntax-level check only)
- Admin "Development Support" → "Fundraising": old general settings form removed; campaign manager is primary. Campaigns: create/edit (rich text), cover URL, PHP target, activate/deactivate/archive/restore, budget + expenses, CSV export. Per-campaign PayPal field removed from the UI (DB column kept, no longer exposed publicly).
- One shared PayPal link (setting `support_paypal_url`, editable in Fundraising; falls back to the NCP link). Migration 006 seeds it only if missing, so an OLD value you set earlier is NOT overwritten: check it in Fundraising.
- Public /support: general contribution section removed; active, non-archived campaigns only, each with cover, target, progress, transparency, budget, shared-link button, reference code ALON-XXXXXX and instructions on naming the campaign.
- Attribution: contributions are only ever assigned by an admin (record form or per-row selector with confirmation, logged in the Activity Log). Unassigned stay unassigned; nothing is deleted or silently reassigned. Duplicate PayPal IDs blocked in UI + DB (case/space-insensitive unique index, skipped with a notice if old duplicates exist).
- Removed from admin: headline/description/amount chips/hosted button/target/progress settings (stored values untouched; headline/description still display if previously set). Homepage "Support" block still uses `support_progress()` which counts only unassigned (historical general) verified contributions.

## Earlier: Alon (Phase 1, Pass 7 — v0.1.7, combines Passes 6 + 7)

## ⚠ NOT build-tested, NOT run against Supabase
Only a syntax-level check was possible (no npm/network). Run `npm i && npm run build`, then run `supabase/migrations/005_pass6_7.sql` and click through every new page.

## Pass 6 (code written, untested)
- FAQ: `/faq` (by listeners/artists/fundraising/general, rich text, draft/published) + Admin → FAQ (add/edit/delete/reorder ↑↓).
- Contact: form on `/contact` → table `inquiries` (public INSERT only, no public read; DB length/email checks; 3/hour per email + global per-minute DB throttle; honeypot/time guard). Admin → Inquiries (unread/read/resolved/archived, search, sort, CSV).
- Creative services: `/services` + Admin → Creative Services (title, rich description, image URL, price text, inquiry link, order, draft/published). Page states purchase is never required.
- Changelog: `/changelog` + Admin (version, category new feature/improvement/bug fix/security, date, draft/published/archived).
- Roadmap extended (not replaced): phase, pass, estimated date, statuses Planned/In development/Testing/Completed/Delayed (+ legacy Available), reorder ↑↓, current version + changelog link on the homepage section.
- Branded 404, error boundary, loading/error/empty states on new pages.
## Pass 7 (code written, untested)
- Sidebar grouped (People / Content / Fundraising / System). Search + status filters on content lists; Waitlist sort; contribution search + verified filter. Delete confirmations + success/error messages kept.
- Draft/published added to Roadmap, Announcements, Partners (public RLS requires published; existing rows stay published). FAQ/Services/Changelog have their own status.
- Rich.tsx: CONFIRMED BUG fixed — a shared global regex had `lastIndex` reset by recursive calls (broke nested/following formatting). Now a fresh regex per call; removed lookbehind (old Safari). Underline added (`__text__`, toolbar U).
- Activity log: `activity_log` gained `admin_email` (set by DB trigger, unspoofable) + `record`. Admin → Activity Log (search, admin filter, date filter, CSV). Status changes, publishing, reorders, inquiry actions, exports logged. Only ids/titles are logged.
- CSV exports: applications, waitlist, inquiries, contributions, campaigns (new), activity log. Admin pages only; data protected by RLS.
- Overview: + unread inquiries, active campaigns, recent activity, version. Only verified contributions counted.
## Not done / limits
- Website Content (site_settings) has no draft state; edits are live on save.
- Existing logging covers actions that already called `log()`; image uploads and some social edits log less detail.
- Rate limiting is DB-level + client guard only (no Netlify function).
- `**bold *italic***` nesting at the very end of a bold span can leave a stray `*`.

## Earlier: Alon (Phase 1, Pass 5 — v0.1.5)

## Pass 5: text formatting (NOT build-tested; never run against Supabase)
- New `src/components/Rich.tsx`: renders stored text as React elements (no raw HTML, so no XSS). Supports paragraphs (blank line), line breaks, extra blank lines as spacing, `#`/`##`/`###` headings, `- ` bullets, `1. ` numbered lists, `**bold**`, `*italic*`, `[text](https://… | /path | mailto:…)`. Any other link scheme (e.g. javascript:) is shown as plain text.
- New `RichEditor` in `ui.tsx`: textarea + B / I / Heading / lists / Link buttons + Preview (same renderer as public pages). Content is still stored as plain text, so there is NO schema change and no migration; old plain-text content still renders (blank lines = paragraphs, single newlines = line breaks).
- Used in: Website Content (all text-area fields), Roadmap, Announcements, Partners descriptions, Support description, Campaign description.
- Public pages now render via `Rich`: Home (hero, mission/vision, intros, why, founding, support, studio, community, roadmap, partners), About, Contact, Privacy/Terms, waitlist supporter info, footer text, Support page + campaign descriptions.
- Not changed: "one per line" fields (Title|Text), announcement banner (stays one inline line), artist application bio (plain; admin view already keeps line breaks), private notes.
- Caveat: old plain text that starts lines with `- ` or `1. ` or `# ` now shows as list/heading; `*word*` shows italic.

## Earlier checkpoint 03 notes
Stack: React + TS + Vite + Tailwind + Supabase + Netlify. Brand tokens in tailwind.config.js.

## ⚠ NOT build-tested
No npm/network in the build sandbox. Only a syntax-level parse of every .ts/.tsx file passed. Run `npm i && npm run build` first and fix any type errors; nothing has been run against a real Supabase project.

## Pass 3 (redesign) — code written, NOT build-tested
- Homepage rebuilt as a mission-first story: Hero, Why Alon exists, Mission/Vision, For Artists, For Listeners, Founding 100 (live counter kept, big tick-bar), Business philosophy (Planned vs Available tags), Roadmap, Support (PayPal + verified progress kept), Behind Alon (PixelVantage Studio™ link), Community (dynamic socials + confirmed partners only). Sticky nav, mobile menu, announcement banner, expanded footer, scroll-reveal + drifting waves (respect reduced motion).
- Admin: Website Content now schema-driven (all copy + per-section show/hide, blank = default) in `src/lib/content.ts`; new Images (upload to Storage `site-images` or https URL, alt, credit), Roadmap, Announcements, Partners (public only if Confirmed+Visible). Privacy/Terms pages render admin-entered text (placeholder until published).
- 003_public_site.sql: roadmap_items, announcements, partners, storage bucket + admin-only write policies, settings validation. Roadmap seeded with only factual/stated-plan items.
- Auth errors: accurate messages (wrong credentials / unconfirmed email / rate limit / network / server) instead of always "invalid"; reset-email failures now reported.
- Env: production build FAILS if VITE_SUPABASE_* missing (vite.config.ts); runtime shows a config error screen; placeholder client no longer points at localhost.
- Photos: none bundled. Slots show abstract placeholders until you upload licensed images. No fabricated artists, partners, testimonials or stats. Lifetime Supporter rewards are not mentioned anywhere.

## Done (earlier checkpoints)
- Stage A: scaffold, Layout, Home, Support, 001_core.sql (see README for schema)
- Stage B (code written, untested):
  - Auth: /admin/login, /admin/reset (password recovery), protected /admin via DB `is_admin()`; no public registration; noindex on admin
  - Artist application form (/founding-100): validation, honeypot + time + throttle, UTM capture; admin approve/reject/waitlist/Founding/notes/archive/CSV; cap of 100 DB-enforced (advisory lock in 002); live public counter
  - Listener waitlist (/listeners): duplicate prevention (unique email), admin list/search/delete/CSV
  - Admin dashboard: Overview (live counts), Applications, Founding Artists, Waitlist, Social Media, Website Content, Development Support, General Settings, Account
  - Social media: platforms Instagram/TikTok/Discord invite/Facebook/YouTube/Spotify/X/custom; domain-checked; add/edit/delete/reorder/hide; placements homepage/footer/contact; live without redeploy
  - Website content editor (home, about, benefits, contact, supporter info, parent org description, footer); public About/Artists/Contact pages read it; parent name+URL fixed
  - Development Support: settings, PayPal link / hosted button ID (official form POST), amounts, currency, target, progress toggle, contribution records with fee/net/verified, CSV export (formula-injection guard); Support page shows verified progress via `support_progress()`
  - 002_stage_b.sql: input limits, https-only links, open/closed switches enforced in RLS, settings validation trigger, supported currencies, progress limited to verified + configured currency

## Remaining
- Stage C: FAQ, creative services, contact inquiries, SEO/sitemap/robots, funding breakdown; real Privacy/Terms wording (you must supply it in Admin → Website Content)
- Stage D: directory, referral analytics, activity log UI (log rows are already written), polish
- Server-side rate limiting (Netlify Function) — only client honeypot/throttle + DB constraints exist
- Logo files from brand board into /public
- Email notifications/confirmations; no emails are sent

## Known issues / notes
- Amount chips on Support only show for paypal.me links (PayPal.Me supports amount in URL). Hosted buttons / other links: amount is chosen on PayPal.
- Duplicate-email error reveals an email is registered (acceptable trade-off for UX).
- activity_log has no UI yet. Contributions are verified manually; webhooks = later.
- New `Fraunces` italic font added to index.html (Google Fonts). If the Netlify build fails on missing env vars, that is intentional.
- Run migration 003 BEFORE deploying this build, or the homepage roadmap/partners/banner queries will error (page still renders).
