# Cloudflare Lab — Vinext

A small independent App Router playground: public articles, authenticated publishing, D1, private R2 bucket (public article images served by the Worker), KV and the Workers Cache API. Do not use actual confidential data. This is a test app, not a hardened multi-user CMS. No connection to Ihsana is configured.

## 1. Install and run locally

Use Node >= 22.22.3 (for example with nvm) and pnpm. The project intentionally uses the supported legacy Wrangler configuration / Cloudflare Vite plugin v1, rather than the newer cf CLI. Resolve dependencies once and commit the generated pnpm-lock.yaml after a successful build.

```sh
pnpm install
cp .dev.vars.example .dev.vars
```

Create a separate development application at https://dashboard.clerk.com/ and paste its `pk_test_...` and `sk_test_...` into `.dev.vars`. Never commit that file. `CLERK_ALLOWED_ORIGINS` must contain the exact origin (no trailing slash); for local development it is `http://localhost:3000`.

```sh
pnpm db:local
pnpm dev
```

Visit http://localhost:3000. The placeholder D1 and KV IDs in `wrangler.jsonc` are for local emulation only. The local migration and Vite dev use Wrangler's default local state directory. If your installed tooling rejects placeholder IDs, provision the real resources first and replace the IDs as below; local operations still do not touch remote resources.

## 2. Create isolated Cloudflare resources

Log in to the intended Cloudflare account, preferably a separate personal testing account. Check resource names before creating anything; do not reuse an existing project database or bucket.

```sh
pnpm exec wrangler login
pnpm exec wrangler whoami
pnpm exec wrangler d1 create vinext-lab-db
pnpm exec wrangler r2 bucket create vinext-lab-images
pnpm exec wrangler kv namespace create vinext-lab-cache
```

Copy the returned D1 database ID and KV namespace ID into `wrangler.jsonc`. The R2 bucket name must match. If names are already in use, choose unique names and update the config (including the Worker name if needed). R2 may require activation/billing setup; check your account and usage limits. No paid plan is intentionally configured here.

## 3. Deploy

```sh
pnpm db:remote
pnpm run build
pnpm exec wrangler deploy --config dist/server/wrangler.json --dry-run
pnpm deploy
```

Use the exact `workers.dev` URL printed by deployment. In the Cloudflare dashboard for **cloudflare-vinext-lab**, open Settings → Variables and Secrets and add these values (prefer secret type, especially the secret key):

- `CLERK_PUBLISHABLE_KEY`: Clerk publishable key
- `CLERK_SECRET_KEY`: matching Clerk secret key
- `CLERK_ALLOWED_ORIGINS`: exact deployed origin (e.g. `https://cloudflare-vinext-lab.YOUR-SUBDOMAIN.workers.dev`, without trailing slash)

Alternatively run the following from the project root; the CLI prompts for values:

```sh
pnpm exec wrangler secret put CLERK_PUBLISHABLE_KEY
pnpm exec wrangler secret put CLERK_SECRET_KEY
pnpm exec wrangler secret put CLERK_ALLOWED_ORIGINS
```

Use a Clerk development instance only for testing. Follow Clerk dashboard domain requirements if you later create a production instance. The publishable key is intentionally exposed by `/api/config`; the secret is never returned. Reload the deployed app after setting variables.

## 4. Smoke tests

1. Load homepage: D1 status should show connected after migration.
2. `curl -i -X POST http://localhost:3000/api/posts` → 401.
3. Sign up / sign in with Clerk and publish a test article and PNG/JPEG/WebP image (max 2 MiB). D1 stores article metadata and R2 stores image bytes. Refresh to confirm persistence.
4. Sign out: public articles remain visible; publishing requires a verified session token.
5. Click each cache test twice within 60 seconds. On a cold cache expect MISS then HIT with unchanged timestamp (KV is eventually consistent and Cache API is data-center-local). First click can already be HIT if somebody else warmed the test key. Test deployed edge cache if the local simulator differs.
6. Check database and bucket contents from Cloudflare dashboard. Use the worker logs if requests fail.

```sh
pnpm test
curl -i http://localhost:3000/api/posts
curl -s 'http://localhost:3000/api/cache?mode=kv'
curl -s 'http://localhost:3000/api/cache?mode=edge'
pnpm exec wrangler tail cloudflare-vinext-lab
```

## Design notes / limitations

- Cache probes intentionally cache only a public timestamp; no user data, session tokens, or article list are shared in cache. These are direct KV and Cache API tests, **not** Vinext ISR / Response Store tests.
- Images are public once published, served through a private R2 binding with MIME checks; signature checks are not complete image decoding or malware scanning. No editing, deletion, quota per user, or admin roles are included. Restrict access and use a throwaway Clerk application if testing publicly. R2/D1 are not atomic together; failed insert triggers best-effort cleanup.
- All publication requests verify Clerk authentication on the server. The explicit origin list must match the request origin. No Clerk Next.js server helper or custom middleware is required.
- A real build and deployment have not been exercised in the authoring environment (npm registry DNS unavailable; no credentials). The supplied Node unit tests exercise image-type detection, not Worker integration. Check `pnpm build`, local smoke tests, then deployed smoke tests before treating this as verified.

## References

- https://vinext.dev/docs/deploying/cloudflare
- https://github.com/cloudflare/vinext/blob/main/.agents/skills/migrate-to-vinext/references/config-examples.md
- https://clerk.com/docs/react/getting-started/quickstart
- https://clerk.com/docs/reference/backend/authenticate-request
- https://developers.cloudflare.com/workers/runtime-apis/cache/
