---
name: ship-today
description: Prompt to product. Turns one idea into a live, paid, launched MVP - a Next.js app with Supabase auth and database, Stripe billing, a brag launch video and a Product Hunt launch - with every deterministic step run by one script. Use when someone says "/ship-today", "Ship Today", "build me an MVP", "turn this idea into a product", "ship a SaaS for X", "prompt to product", or wants to carry on with a product that has a ship.json in it.
---

# Ship Today

One idea in, one launched product out. The stack is fixed so nothing has to be
decided twice: **Next.js** (App Router, TypeScript, Tailwind), **Supabase**
(auth, Postgres, row level security), **Stripe** (Checkout, billing portal,
webhook), **brag** (launch video), **Product Hunt** (launch).

## How this skill works

`scripts/ship.mjs` does everything that needs no judgement: scaffolding, env
files, pinning the database, the Stripe webhook, the checks, the deploy, the
gallery frames, the launch fields. You do the parts that need judgement: the
brief, the schema, the product's one core loop, and the copy.

```
ship-today <command>                            # if it is on the PATH (npm i -g / npx ship-today)
node <skill-dir>/scripts/ship.mjs <command>     # always works
```

People can also start from a terminal: `npx ship-today "the idea"` installs
this skill if needed and opens Claude Code on it. `ship-today help` lists the
commands.

**Say little.** A run is long, so output is the cost. Report one line per
stage (what was done, what is next), show script output only when it fails,
and never restate the plan: `ship-today status` is the plan.

**`ship-today status` is the plan.** It prints every stage and the next action. Run it
at the start, after each stage, and whenever you are unsure. Do not keep the
plan in your head or in a document. The product's state lives in `ship.json` at
its repo root; resuming a product is `cd` there and `ship-today status`.

Rules that hold the whole way:

- **If a step can be scripted, it goes in the script.** When you find yourself
  doing the same mechanical thing by hand, add a command to `ship.mjs` instead.
- **Cut scope, not corners.** A first version has one core loop and at most
  three features. Everything else goes in `ship.json` under `later`.
- **Secrets never pass through chat.** Two keys are pasted by the person into
  `.env.local` (`ship-today env` says which and where). Never ask for them in a
  message, echo them, or commit them.
- **Ask once, at the start, then do everything.** The point is that the person
  does not have to. In one question right after the brief, get a yes or no
  for each of: creating a Supabase project (it can cost money), deploying
  publicly, and using Stripe live mode. A yes holds for the whole run: do not
  ask again at the stage. The one thing always asked at the time is
  scheduling the Product Hunt launch, because it sets a public date.
- **Collect what only a person can do into one list**, as early as possible
  (sign-ins such as `npx vercel login`, keys to paste), and keep working on
  everything that does not depend on it.

## Stages

### 0. Idea check (before any code)

Load the Product Hunt tools and search for what already exists:
`search_products` for the idea, `get_alternatives` on the closest hit. Thirty
seconds of this decides the angle. Tell the person in two or three lines: what
exists, the gap, and the angle you are taking. If the idea is already well
served and you have no angle, say so before building.

Pick the name and a slug. Then:

```
ship-today doctor
ship-today new <slug> --name "Name" --tagline "under 60 characters" --parent <folder for the new repo>
```

Each product is its own repo. Never scaffold inside another project.

`ship.json` records `agent` (the AI tool) and `services` (what the person
ticked in `ship-today setup`). `new` writes that tool's local MCP file with
those services. A stage whose service is not in the list shows as `skip` in
`ship-today status`: leave it skipped, do not build around it. If a service's
MCP tools are missing when a stage needs them, tell the person to run
`ship-today setup` in a terminal (it signs in to each one), then carry on with
what does not need it.

`new` also makes and links the Vercel project (nothing is deployed) and adds
the Vercel MCP to `.mcp.json`. If it prints "vercel: not signed in", the person
runs `! npx vercel login` once, then `ship-today vercel`. Do not wait on it:
carry on with the brief, it only blocks the deploy.

### 1. Brief

Fill `ship.json`: `description`, `audience`, `coreLoop` (the one thing a user
does, in a sentence), `features` (three at most), `plans` (price in minor
units; `interval` is `month`, `year` or `once`; a `price: 0` plan is fine and a
free-only product skips payments). `ship-today status` validates it.

### 2. Database (Supabase MCP)

Read `references/stack.md` first. It holds the one rule that matters most:
**check which project the Supabase MCP is pointed at before you write to it.**
The MCP in the session you started from may be pinned to a different product's
production database.

1. Find or create the project, then `ship-today supabase <ref> <url> <publishable key>`
   (values from `get_project_url` and `get_publishable_keys`). This pins the
   new repo's `.mcp.json` and fills `.env.local`.
2. Write the product's own tables as `supabase/migrations/0002_*.sql`, with
   row level security on every table. `0001_base.sql` (profiles and plan) is
   already there.
3. Apply the migrations in order with `apply_migration`, run `get_advisors`
   for security and fix what it reports, then `generate_typescript_types` into
   `src/lib/database.types.ts`.
4. `ship-today done database`

### 3. Payments (Stripe MCP)

Skipped when every plan is free. Read the Stripe part of `references/stack.md`.

1. In **test mode**, create one product and one price per paid plan with the
   Stripe MCP, matching `ship.json` exactly (amount, currency, interval).
2. `ship-today set plans.<key>.stripePriceId price_...` for each.
3. Ask the person to paste `STRIPE_SECRET_KEY` and `SUPABASE_SECRET_KEY` into
   `.env.local`. `ship-today env` prints the exact pages to copy them from.

Checkout, the billing portal and the webhook are already written. The
webhook endpoint itself is created after the deploy.

### 4. Build

The scaffold gives you sign-in, a signed-in home at `/app`, pricing, billing
and a placeholder landing page. Your work:

- **The core loop** in `src/app/app`: the one thing from `coreLoop`, working
  end to end against the real tables. Gate paid features on
  `getAccount().plan`.
- **The landing page** at `src/app/page.tsx`: what it is, who it is for, the
  loop shown rather than described, one call to action.
- Plan features in `ship.json` so the pricing page reads right.

Read `AGENTS.md` in the new repo before writing Next.js code: the installed
version may differ from what you remember. Add any new public page to
`smoke` in `ship.json` (an array of paths) so the check covers it. Commit as
you go, then `ship-today done build`.

### 5. Check

```
ship-today check
```

Typecheck, lint, production build, then it starts the build and requests every
route; with a Stripe key present it also confirms each price id matches
`ship.json`. Fix and rerun until it passes. A later edit to `src/` makes the
check stale, and `ship-today status` will say so.

### 6. Deploy

Ask first. Then:

```
ship-today deploy --confirm           # pushes .env.local to the linked Vercel project, deploys, records the url
ship-today stripe-webhook             # creates the endpoint, writes the signing secret
ship-today deploy --confirm           # again, so the host has the webhook secret
```

If Vercel is not signed in, the person runs `! npx vercel login` once. Then
they add `<url>/auth/callback` to the Supabase redirect list (the script
prints the reminder; the MCP cannot change auth settings). Finish by signing
in on the live site and buying the paid plan with card `4242 4242 4242 4242`:
the plan on `/app` should change. That purchase is the real acceptance test.

### 7. Video (brag)

Run the **brag** skill from the product's repo; it reads the code and makes
the launch video. Then:

```
ship-today set launch.video <path to the mp4>
ship-today frames                     # stills for the Product Hunt gallery
```

### 8. Launch (Product Hunt MCP)

`ship-today launch-kit`, then follow `references/launch.md`. The launch is a draft
until the person picks a day and approves the preview. Never schedule on your
own judgement.

## Optional add-ons

None is needed. `ship-today addons` shows which are on for this machine and how
to add the rest. Use one when it is on; never stop a run to ask for one.

- **ElevenLabs** (narration for the video). If the ElevenLabs MCP is loaded,
  use it. Otherwise, with `ELEVENLABS_API_KEY` set,
  `ship-today voice "line" --out launch/voice-01.mp3` makes one line of
  narration. Write the script to complement the picture, not read it out.
  With neither, the video ships with music and captions only.
- **caveman** (shorter replies). If the caveman skill is installed, turn it on
  for the build and check stages, where most of the output is. Code, commit
  messages, copy and anything the person must approve stay in normal prose.
- **Stripe CLI** (local webhooks) and **ffmpeg** (gallery stills).

## When something is missing

- A stage's MCP tools are not loaded: ToolSearch for them by server name. If a
  server only offers `authenticate`, run it and give the person the link.
- The Supabase MCP has no project tools (it is pinned elsewhere): the new repo
  has its own unpinned `.mcp.json`. Either the person creates the project at
  <https://database.new> and gives you the ref, or they reopen Claude Code in
  the new repo and say "carry on".
- The script lacks a command you need: add it, in the same style.
