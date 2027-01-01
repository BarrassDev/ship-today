# Supabase and Stripe: the rules and the traps

Most of this was learned the hard way on a shipped product. Read it before the
database and payments stages.

## Supabase

### Check the project before every write

MCP servers are fixed when a session starts. If this session began in another
repo, its Supabase MCP may be pinned to that product's **production** project.
Before the first `apply_migration`, `execute_sql` or `deploy_edge_function`:

1. Call `get_project_url`.
2. Compare the ref in it with `supabase.projectRef` in `ship.json`.
3. If they differ, stop. Do not write. See "When something is missing" in
   SKILL.md.

There is no undo for a migration applied to the wrong database.

### Schema

- `list_tables` before any change, so you know what is there.
- Every table in `public` gets `alter table ... enable row level security` and
  explicit policies. A table with RLS on and no policy is closed to everyone
  but the secret key, which is the right default for anything only the server
  writes (like `profiles`).
- Write policies as `(select auth.uid()) = user_id`, not `auth.uid() = user_id`:
  the subselect is evaluated once per query, not once per row.
- Index every foreign key and every column a policy filters on.
- Functions: `security definer` only when needed, always with
  `set search_path = ''`, and revoke execute from `public`, `anon` and
  `authenticated` unless people are meant to call it.
- One migration per logical change, numbered, kept in
  `supabase/migrations/`. The file in the repo and the migration applied
  through the MCP must be the same text.
- After applying: `get_advisors` (security, then performance). Fix every
  security finding before moving on.

### Keys

| Env name | What | How it gets there |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | project URL | `get_project_url` then `ship-today supabase` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public key, safe in the browser | `get_publishable_keys` then `ship-today supabase` |
| `SUPABASE_SECRET_KEY` | bypasses RLS; only the Stripe webhook uses it | a person pastes it into `.env.local` |

The MCP cannot read the secret key, and should not.

### Auth

Sign-in is an emailed link, which works on a new project with no setup. Two
things a person must do in the dashboard, because the MCP cannot:

- **Authentication > URL Configuration**: set Site URL to the live URL and add
  `<url>/auth/callback` to the redirect list. Without it the emailed link goes
  to localhost.
- The built-in email sender is limited to a few messages an hour. Fine for a
  launch-day test, not for real traffic: set a custom SMTP sender before
  launch day.

Adding Google or GitHub sign-in later is an OAuth app per provider whose
callback is `https://<ref>.supabase.co/auth/v1/callback`.

## Stripe

- **Test mode first, the whole way through.** Go live only when a test
  purchase has changed a plan on the deployed site. Live mode means new
  products, prices, key and webhook: test objects do not carry over.
- The Stripe MCP signs in to one account and mode. The price ids you create
  with it must belong to the same account and mode as the `STRIPE_SECRET_KEY`
  in `.env.local`. `ship-today check` verifies this by fetching each price with the
  key.
- Give each product the tax code for software as a service (`txcd_10103000`).
  Accounts with Stripe's managed tax handling refuse checkout for a product
  without one ("the product tax code is missing").
- Prices are immutable. To change an amount, create a new price, point
  `ship.json` at it, and archive the old one.
- The plan a person is on is decided by the **webhook**, never by the
  success page. The success URL can be opened by anyone.
- The webhook listens for `checkout.session.completed`,
  `customer.subscription.updated` and `customer.subscription.deleted`.
  `ship-today stripe-webhook` creates the endpoint with exactly these and stores the
  signing secret, which Stripe shows only once.
- The subscription's period end moved from the subscription to its items in
  newer API versions. The webhook reads both.
- Turn on the customer portal once (**Settings > Billing > Customer portal**:
  cancel, update payment method, switch plan) or `/api/portal` returns an
  error. A person does this in the dashboard.
- Local webhook testing needs the Stripe CLI
  (`stripe listen --forward-to localhost:3000/api/stripe/webhook`). Without it,
  test billing on the deployed site.

## Next.js

- The new repo's `AGENTS.md` points at the docs bundled with the installed
  version. Read the relevant page before using an API from memory.
- Next 16 calls middleware `proxy`. `ship-today new` writes the right file.
- New apps have **Cache Components** on (`cacheComponents: true` in
  `next.config.ts`). Three rules follow, and breaking any fails the build:
  - No `export const revalidate` or `dynamic`. To cache, put `"use cache"` at
    the top of the function with `cacheLife("minutes")` and `cacheTag("name")`
    from `next/cache`; after a write, call `updateTag("name")`.
  - Anything that reads the request (`cookies()`, `searchParams`, so
    `getAccount()` too) must render inside `<Suspense>`. Keep the page
    component synchronous and put the reading in an async child.
  - A `"use cache"` function cannot read the request. Read it outside and pass
    the value in.
- Redirects after sign-in and checkout use the request's own origin, so there
  is no site URL to configure in the app.
- Every route handler that trusts the sign-in cookie and changes something
  starts with `if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });`
  from `src/lib/csrf.ts`. Checkout, the billing page and sign-out already do.
  Add it to each new one. Not the Stripe webhook: its signature is the check.
- `getAccount()` also returns `subscriptionStatus` and `currentPeriodEnd`. A
  failed renewal keeps the plan with the status `past_due` while Stripe
  retries the card; the plan goes back to free when Stripe gives up.
- `next.config.ts` already sends four baseline headers (no framing, no type
  guessing, a referrer policy, and a short content security policy). Keep
  them, and merge any fuller policy into the same `headers()` rather than
  adding a second one.
- Never show a service's own error text to the person. Say what happened in
  plain words, as the login page does.
- `ship.json` is imported by `src/lib/config.ts`. Plans, prices and copy on the
  pricing page come from it. Change the JSON, not the page.
