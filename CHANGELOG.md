# Changelog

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
