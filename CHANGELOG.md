# Changelog

## 0.5.0

- The questions phase, a new first stage: one round with you about the
  product, its look and the go-aheads, each question with a suggested answer.
  What your prompt already says is not asked again.
- `DESIGN.md` for every product, in Google's open format: colours, type,
  radius, spacing and voice. `ship-today design` starts it, checks it
  (unreadable text fails) and writes `design/tokens.css` for the app.
- Every later stage follows it, so screens, the landing page, the launch
  images and the videos share one style.
- `ship-today questions` and `ship-today answer`.
- One command starts everything. `npx ship-today "an idea"` now does the
  first-run setup itself, then opens your AI tool with the whole sequence, so
  it runs from the idea check to the verdict without a second command.
- `ship-today resume` carries on with the product in the current folder.
- `ship-today status` outside a product prints the whole sequence.

## 0.4.1

Fixes to the built-in Next.js starter. Products already made keep their own
copy of these files; new ones get the fixes.

- A one-time plan now makes a Stripe customer for the buyer, so they get the
  billing page and can be found for a refund.
- Checkout, the billing page and sign-out refuse requests that do not come
  from the product's own pages.
- A failed renewal no longer drops the customer to free at once. The plan
  stays while Stripe retries the card, and the signed-in page asks them to
  update it.
- The login page says what went wrong in plain words instead of showing the
  sign-in service's error text.
- `getAccount()` returns the subscription status and the period end.
- New products send four baseline security headers, and the login page
  explains a sign-in link that did not work.
- Checkout sends someone already on a plan back to their page instead of
  charging them again.
- `deploy` notes that Vercel's free plan is for non-commercial use when the
  product has a paid plan.
- The CLI no longer passes a flagged skill's own name or path to the shell
  or the disk unchecked, and the file that can hold keys is readable by its
  owner only.

## 0.4.0

- Prompt to validation. Every product now starts with a bet: who will do
  what, the one countable signal that proves it, how many and by when. The
  first version is cut to what that test needs.
- The launch is the test: a launch video, two or three short videos with
  different hooks, Product Hunt and other places all ask the same claim.
- A new last stage, validate. `ship-today signal visitors=412 paid=3` records
  the real totals and shows where the bet stands; `ship-today verdict
  go|change|stop "why"` records the decision. `change` files the bet and
  opens a new one.
- Upvotes and views are recorded as reach and never accepted as the signal.

## 0.3.0

- The Ship Today library: guidance your AI tool reads before it researches.
  Stack presets with their skills already found, UI library recipes, selling,
  launch content, hardening and local automation. One entry on each shelf is
  free; Pro opens the rest.
- `ship-today library` connects it to Claude Code. `ship-today library <key>`
  connects it with your key from the site. Setup adds it by itself, and new
  products for other tools get it in their MCP file.
- At the end of a run your AI can add the product to the Shipped wall for you.

## 0.2.0

- Any stack. Say it in the idea ("a Tauri desktop app", "an Expo app", "a Go
  CLI") and the product is built on that; Next.js stays the default for web
  products.
- Layer 0, a new first stage: the stack is researched from its current docs
  and the skills written for it are collected before anything is built.
- `ship-today skills` finds the best-known skills on skills.sh for each
  technology; `ship-today skills add` installs them into the product, audited.
- The model recommends the services a product needs, and `ship-today connect`
  adds them and signs in to each in the browser. Nineteen built in (Neon,
  Clerk, Paddle, RevenueCat, Netlify, Cloudflare, Render, Railway, Expo,
  Resend, PostHog, Sentry, Context7 and the original six); any other hosted
  MCP server with `--mcp`.
- `ship-today scaffold "<command>"` runs a stack's own generator into the repo.
- `ship-today check` and `ship-today deploy` run the stack's own commands.
- `ship-today new --services a,b` picks services for one product.

## 0.1.1

First release.

- `npx ship-today "an idea"` opens Claude Code on the idea with the skill loaded.
- Eight stages: idea check, scaffold, database, payments, build, check, deploy, launch.
- One zero-dependency CLI for every step that needs no judgement.
- Scaffold: Next.js with Supabase sign-in, Stripe checkout, billing portal and webhook.
- Vercel project linked during the scaffold; deploy pushes keys and records the address.
- Launch kit: gallery stills from the video and the Product Hunt fields.
- Wrappers for Codex, Gemini CLI, Cursor, Copilot, Windsurf, Cline, OpenCode and Aider.
- `npx ship-today` with nothing after it is a guided setup: pick your tool and
  services, sign in to each, and get the right local MCP file per product.
- Optional: ElevenLabs narration, caveman, ffmpeg, Stripe CLI.
