# Security

## Reporting

Please do not open a public issue for a security problem. Use **Report a
vulnerability** under the repository's Security tab:
https://github.com/BarrassDev/ship-today/security/advisories/new

You should hear back within a few days.

## What Ship Today touches

Ship Today runs on your machine with your own accounts. It is worth knowing
what that means:

- It writes keys to `.env.local` in the product folder, which is git-ignored,
  and copies them to your Vercel project when you deploy.
- The CLI refuses to take secret keys as arguments, so they do not land in
  shell history or a chat transcript. Paste them into `.env.local` yourself.
- It creates Stripe products, a Stripe webhook, Supabase tables and a Vercel
  project in the accounts you connect. Start in Stripe test mode.
- Nothing is sent to the Ship Today authors. There is no telemetry.

Only the latest release is supported.
