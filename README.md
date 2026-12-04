# Alon by PixelVantage Studio™

Alon is an independent Filipino music project. The React, TypeScript and Vite frontend deploys to Cloudflare Pages. Supabase continues to provide authentication, Postgres, RPCs, and Storage.

- Production site [alon.pixelvantage.online](https://alon.pixelvantage.online)
- Studio [pixelvantage.online](https://pixelvantage.online)

## Local setup

Use the Node version in `.node-version`. Copy `.env.example` to `.env.local`, then enter the two browser-safe Supabase values below.

```sh
npm ci
npm run dev
npm run build
npx tsc --noEmit --noUnusedLocals
```

The project has no lint script or linter configuration. The build runs the TypeScript check and generates the static site in `dist`. To test Pages routing locally, run `npx wrangler pages dev dist` after a build. Vite preview is useful for application checks, but Pages handles the platform redirects and response headers.

| Variable | Value and handling |
| --- | --- |
| `VITE_SUPABASE_URL` | HTTPS origin of the **existing** Supabase project. Keep the same project used by the Netlify deployment. |
| `VITE_SUPABASE_ANON_KEY` | Supabase **Publishable** key or legacy **anon** key for that project. Vite bundles this into public JavaScript. The build rejects privileged key types. |
| Server-side secrets | This static deployment needs none. Keep Supabase secret/service-role keys, DB passwords, SMTP credentials and hosting API tokens outside `VITE_*` variables, source, and deployment archives. |

## Preserve the database

Reuse the existing Supabase project and its Auth users, Storage buckets, schema and RLS. Phase 3 Pass 5.6 adds **no SQL migration**. The current app expects migrations **001–014**. If the existing database is behind, identify its last applied migration and apply only the pending files in order. On a new, empty project, apply 001–014 in order. For a new project, disable public Auth registration, create the admin under Authentication → Users, and add its existing user ID to `admin_profiles`. Keep an export or backup of the production database and any Storage content before changing its schema.

## Deploy to Cloudflare Pages

1. Create a Pages project on the free plan. For Git builds, set the root to the folder containing `package.json`, the build command to `npm run build`, and the output directory to `dist`. Configure the two variables above under Variables and Secrets, using the correct values for each environment, and rebuild. For a manual Pages deployment, run the build locally and upload the contents of `dist`, including `_redirects` and `_headers`.
2. Verify the Pages preview while Netlify remains live. In **Pages → Custom domains**, add `alon.pixelvantage.online`. If your DNS is external, use the CNAME target shown by Pages and point the `alon` subdomain to that target. Keep the parent domain’s DNS and hosting settings intact. Wait for the custom hostname and its HTTPS certificate to become active.
3. Configure Supabase Auth and complete the checks below on the custom hostname. Search published CMS link fields, rich text and image URLs for dependencies on the old Netlify host. Update any such values deliberately in admin. The source migration does not rewrite stored content or Storage URLs.
4. Submit `https://alon.pixelvantage.online/sitemap.xml` through your search tooling if used. Static pages have production canonicals and Open Graph metadata. The sitemap includes public static routes. Admin routes use `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store`. Dynamic artist profiles use `noindex` while the Pages fallback serves the app shell.

Pages serves clean public paths from the generated route HTML files. Dynamic routes, including admin routes and artist profiles, use the default SPA fallback. A top-level `404.html` would disable that fallback. Unknown routes receive the app's not-found screen after the shell loads. There are no runtime functions or Netlify packages in this project. The app talks directly to Supabase using RLS and RPC permissions.

Official setup references [Pages build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [SPA serving](https://developers.cloudflare.com/pages/configuration/serving-pages/).

## Supabase authentication cutover

In **Authentication → URL Configuration**, add the exact redirect URL `https://alon.pixelvantage.online/admin/reset`. For testing, add only the exact Pages preview origin plus `/admin/reset` that you control, and `http://localhost:5173/admin/reset` if needed. Keep the existing Netlify recovery URL during the rollback window. Once the custom hostname is ready, set **Site URL** to `https://alon.pixelvantage.online`. Check any customized recovery email template and request a fresh reset from the new hostname. The app builds the callback from the origin that requested the reset. Admin sessions and cookie preferences are origin-specific, so existing users need to sign in again or make a fresh cookie choice. Existing users and database records stay in Supabase.

[Supabase Auth redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls)

## Verification before redirecting Netlify

| Area | Verify on the Cloudflare custom hostname |
| --- | --- |
| Routing and SEO | Paste and hard-refresh `/support`, `/founding-artists`, `/admin/login` and `/admin/reset`. Confirm `/founding-100` redirects to the new directory. Check the canonical on `/faq`, and load `/robots.txt` and `/sitemap.xml`. |
| Authentication and storage | Sign in and out with an authorized test admin. Open a protected route signed out and confirm access is denied. Request a fresh reset and verify its return URL and subsequent login. Check existing public images and upload a test image with admin permissions. |
| CMS | Save a test draft and confirm it stays private. Publish a reversible change, check it signed out, and restore the previous content. Check FAQ and Development Updates. |
| Fundraising | Check published campaigns, the currency and verified contribution totals against admin records. Check planned and actual allocations. Open the intended PayPal destination without submitting a real payment. |
| Founding Artists and direct support | Confirm the count, profiles, filters and old URL. Check approved and enabled payment methods on an authorized profile and confirm the button is absent on a profile with no enabled verified methods. Keep artist support separate from campaign verification. |
| Legal pages and inquiries | Open FAQ, Privacy, Terms, Cookie and Copyright pages. Check dates on published versions. Submit labeled test messages through the privacy and copyright forms and confirm the private admin inbox receives them. |
| Cookie consent and mobile | At narrow phone width, test Reject, Customize and Accept in a clean browser. Reopen Cookie Settings to withdraw permission, reload and confirm the choice persists. Verify no optional attribution is sent before permission. Check navigation, footer, forms and support dialogs for overflow and keyboard access. |

## Redirect the old Netlify deployment

Keep the existing Netlify deployment available through the checks above. After Cloudflare passes them, retain the existing Netlify production deployment as the rollback point. Manually deploy **only** the `deployment/netlify-redirect` folder to the existing Netlify site. It ships temporary, forced **302** redirects so you can validate cutover and undo it. Test the homepage, an existing nested path, `/founding-100`, and a URL with a query string. Once redirects and key workflows have been verified, change `302!` to `301!` in that folder and redeploy it to make the move permanent. Keep the old hostname serving redirects so inbound links continue to work.

During the temporary phase you can restore the prior Netlify production deployment and the previous Supabase Site URL if Cloudflare has a blocking issue. Request new password recovery emails on the hostname in use. After the rollback window, remove stale preview and old-host entries from the Supabase allowlist as appropriate.

[Netlify redirect options](https://docs.netlify.com/manage/routing/redirects/redirect-options/)

Distribute the source project without `.env` files, `node_modules`, or `dist`. Keep the placeholder-only `.env.example`. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for verification results and open items.

cloudfare deploy 1
