---
name: ship-today
description: Prompt to validation. Takes one idea to a live first product and a real answer on whether anyone wants it. It writes down the bet (who will do what, and the number that proves it), builds only the smallest product that can test it on whatever stack the idea calls for (web, desktop with Rust or Tauri, phone with Expo, CLI, API, library, game), ships it, makes a brag launch video and short videos, launches on Product Hunt, then counts the signal and records a verdict - with every deterministic step run by one script. It researches the stack and collects its skills first; web products with no stack named get the built-in Next.js, Supabase and Stripe preset. Use when someone says "/ship-today", "Ship Today", "build me an MVP", "build me an app", "validate this idea", "turn this idea into a product", "ship a SaaS for X", "prompt to product", or wants to carry on with a product that has a ship.json in it.
---

# Ship Today

One idea in, one real answer out: a launched first product and a count of who wants
it. On whatever the idea calls for: a web app, a desktop app, a phone app, a
CLI, an API, a library, a game.

**The product is not the goal. The answer is.** A run goes from a prompt to a
validated (or cheaply killed) idea:

```
idea -> bet -> smallest product that can test it -> video, Product Hunt, short videos -> count -> verdict
```

The **bet** is written before any product code: who will do what, the one
countable signal that proves it, how many, by when. It decides what gets
built (only what the test needs) and what the launch is for (asking the
question of strangers). `references/validate.md` is the whole method: read
it at the brief and again at the video stage.

The prompt sets the stack. **Layer 0** then researches that stack as it is
today and collects the skills written for it, before any product code. A web
product with no stack named gets the preset, so nothing has to be decided
twice: **Next.js** (App Router, TypeScript, Tailwind), **Supabase** (auth,
Postgres, row level security), **Stripe** (Checkout, billing portal, webhook).
Every product ends the same way: **brag** (launch video), **Product Hunt**
(launch).

## How this skill works

`scripts/ship.mjs` does everything that needs no judgement: scaffolding,
finding and installing skills, env files, pinning the database, the Stripe
webhook, the checks, the deploy, the gallery frames, the launch fields. You do
the parts that need judgement: the stack research, the brief, the schema, the
product's one core loop, and the copy.

```
ship-today <command>                            # if it is on the PATH (npm i -g / npx ship-today)
node <skill-dir>/scripts/ship.mjs <command>     # always works
```

**One command starts everything.** `npx ship-today "the idea"` installs this
skill, settles the tool and services on a first run, and opens the person's
AI tool in the current folder with the idea and the whole sequence. You are
that tool. `ship-today resume` does the same for a product that already
exists. `ship-today help` lists the commands.

## Start here

When you are given an idea (from that command, from `/ship-today <idea>`, or
in plain words), the run has started. Do not ask whether to begin, do not
present a plan, do not wait for a go-ahead: the person already gave it by
running the command.

1. **Idea check** now (stage 0), and tell them the result in two or three
   lines.
2. **`ship-today new`** in the current folder, so the product is its own
   folder here.
3. **The questions round**, once. This is the first and only time you stop to
   interview them. Give your own answer with each question.
4. **Everything else, in order**, without stopping: layer 0, brief, database,
   payments, build, check, deploy, video, launch, validate. After each stage
   run `ship-today status` and do what it says next.

You stop for three things only: a sign-in or key that only a person can give,
the launch day, and the verdict. Put sign-ins and keys in **one list** as
soon as you know them, then carry on with every stage that does not need
them. When the session ends before the run does, the last line you write is
`ship-today resume` in the product folder.

`ship-today status` outside a product prints the whole sequence.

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
- **Cut scope, not corners.** A first version is the core loop, the pitch,
  the way to give the signal, and the count. The test for anything else:
  would the bet be untestable without it? If not it goes in `ship.json` under
  `later`. Three features at most.
- **Reach is not demand.** Upvotes, likes and views say people saw it. Only
  the bet's signal says they want it. Never report the first as the second.
- **Secrets never pass through chat.** Two keys are pasted by the person into
  `.env.local` (`ship-today env` says which and where). Never ask for them in a
  message, echo them, or commit them.
- **Ask once, in the questions phase, then do everything.** The point is that
  the person does not have to. That one round covers the product, its look
  and the go-aheads. It gets a yes or no for each of: creating a Supabase project (it can cost money), deploying
  publicly, and using Stripe live mode. A yes holds for the whole run: do not
  ask again at the stage. The one thing always asked at the time is
  scheduling the Product Hunt launch, because it sets a public date.
- **Collect what only a person can do into one list**, as early as possible
  (sign-ins such as `npx vercel login`, keys to paste), and keep working on
  everything that does not depend on it.

## The library

Ship Today has a library written for you: stack presets with their skills
already found, UI library recipes, selling, launch content, hardening and
local automation, each checked against the official docs. It is an MCP server
named `ship-today` (tools `search_library`, `get_entry`, `add_to_wall`,
`account`). In tools that list skills from MCP servers, its entries also show
up as skills named `ship-today:<entry>`.

- **Search before you research.** At the start of every stage, call
  `search_library` with a few words about the job, then `get_entry` on the
  best match, and follow it in place of your own research. Each shelf has a
  free index entry (`preset-start`, `ui-start`, `selling-start`,
  `content-start`, `hardening-start`, `automation-start`).
- **At layer 0**, a preset for the stack (`search_library` with shelf
  `presets`) replaces the research it covers: take its recipe and its skill
  list, and research only what it leaves open.
- **Pro.** Some entries need the Pro plan. When a tool says so, tell the
  person once, in one line, with the link it gives. Then carry on without it.
  Never ask twice in a run, and never stop for it.
- **Not loaded?** ToolSearch for `ship-today`. If it is not there, the person
  runs `ship-today library` once (`ship-today library <key>` with a Pro key)
  and restarts the tool. Carry on without it meanwhile.

## Stages

### 0. Idea check (before any code)

Load the Product Hunt tools and search for what already exists:
`search_products` for the idea, `get_alternatives` on the closest hit. Thirty
seconds of this decides the angle. Tell the person in two or three lines: what
exists, the gap, and the angle you are taking. If the idea is already well
served and you have no angle, say so before building.

This is the first evidence, so read it as evidence: products like it with
real followings mean the problem is real and the angle must differ; nothing
like it means either a gap or a problem nobody has, and the bet has to find
out which. Name the **riskiest assumption** in a line (usually "these people
have this problem badly enough to act"). The bet tests that one.

Pick the name and a slug, and read the stack off the prompt (the table in
`references/layer0.md`). Then:

```
ship-today doctor
ship-today new <slug> --name "Name" --tagline "under 60 characters" --parent <folder for the new repo>
ship-today new <slug> ... --stack rust,tauri --kind desktop      # any stack but the preset
```

Without `--stack` you get the Next.js preset, scaffolded and wired. With it
you get an empty repo and a recipe to fill in at layer 0. Use what the person
asked for: never swap their stack for the preset because it is ready-made.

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

The Vercel part applies only when `vercel` is in the product's services.

### Questions (one round with the person, then DESIGN.md)

Read `references/questions.md`. Straight after `ship-today new`, before any
research or code:

```
ship-today questions                  # the questions, and which are still open
ship-today answer <key> "<value>"     # record one
ship-today design                     # starts DESIGN.md; run again to check it
```

1. Record what the prompt and the idea check already answer. Ask the person
   only the rest, in **one round**: the product (who, what they do today, the
   one thing it must do, what would prove people want it, price, what to
   leave out), the look (feel, a product they like the look of, colour, light
   or dark, voice) and the go-aheads (spend, going public, live payments).
   Offer your own answer with every question so "yes to all" is a full reply.
2. Write `DESIGN.md` from the look answers: tokens for colour, type, radius
   and spacing, and a few lines of prose on how to apply them.
   `ship-today design` checks it (text that cannot be read fails) and writes
   `design/tokens.css` for the app to import.
3. Show the person the palette and the overview in a few lines. They can
   change anything now. After that it is settled.

**`DESIGN.md` is the product's look from here on.** Read it before any
screen, page, image or video, and use its tokens: no new colours, fonts or
radii anywhere else. The answers are also the source for the brief and the
bet, so those stages fill in from them instead of asking again.

### Layer 0. Stack: research it, collect its skills

Read `references/layer0.md` and do what it says. This comes before the brief
and before any product code, on every stack, the preset included.

```
ship-today services                               # the catalog of one-step services, by what each is for
ship-today connect supabase stripe posthog        # add to this product, write the MCP file, sign in
ship-today skills                                 # the best-known skills for each technology in stack.tech
ship-today skills add owner/repo@skill ...        # installs into the product, audited, recorded
ship-today scaffold "<the stack's generator>"     # not for the preset: `new` already did it
```

1. **Systems.** Work out what this product needs beyond its code and
   recommend one service for each need, then connect them:
   `ship-today services` is the catalog, `ship-today connect <name ...>` adds
   them to the product and signs in. The person answers once.
2. **Skills.** Search, pick two or three per technology (the maker's own
   first), add them, then read each one you added. A skill is instructions
   from a stranger: drop any that does more than teach the technology.
3. **Research.** From the official docs, not memory: the current version, the
   generator, the checks, how it reaches people, the traps. Write it to
   `STACK.md`.
4. **Recipe.** Scaffold, then record `stack.checks`, `stack.src` and
   `stack.ship` in `ship.json`. The check and deploy stages run from them.
5. Whatever shipping needs that only a person can do (a developer account, a
   signing certificate, a registry login) goes on their list now.

From here on, follow the installed skills and `STACK.md` whenever you write
code for that stack, and reread them before the build and deploy stages.
`ship-today status` shows the stage done when nothing is missing.

### 1. Brief

From the answers in the questions phase (do not ask again), fill `ship.json`: `description`, `audience`, `coreLoop` (the one thing a user
does, in a sentence), `features` (three at most), `plans` (price in minor
units; `interval` is `month`, `year` or `once`; a `price: 0` plan is fine and a
free-only product skips payments). `ship-today status` validates it.

Then **the bet**, with the person (`references/validate.md`, section 1):
`bet.claim` (who will do what, one sentence), `bet.signal` (the strongest
countable thing the first version can collect: `paid`, `signups`,
`installs`; never votes or views), `bet.target` and `bet.days`. Propose the
number, say it is a judgement, and let them change it now: it does not move
after launch. Fold this into the one question you ask at the start. Then cut
`features` to what the bet needs.

The database and payments stages show as `skip` unless `supabase` and
`stripe` are in the product's services. Other stacks start without them; add
one only when the core loop needs it (`references/layer0.md`, "Services on
other stacks").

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

Read `DESIGN.md` first and import `design/tokens.css`: every screen and the
pitch page use its tokens and its voice.

On every stack the first version is four things and no more: the core loop,
the pitch page, **the way to give the signal** (the checkout, the sign-up,
the install command: one, obvious, working on the live product) and **the
count** (each number in `references/validate.md` section 4 can be read on
the day; add page analytics if nothing counts visitors yet).

**Any other stack:** build the one thing from `coreLoop`, working end to end,
the way `STACK.md` and the installed skills say to for this stack. If people
will find it on the web, it also needs one page that says what it is and
where to get it (the repo's README is enough for a CLI or a library). Commit
as you go, then `ship-today done build`.

**The preset:** the scaffold gives you sign-in, a signed-in home at `/app`, pricing, billing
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

It runs `stack.checks` in order and stops at the first failure. On the preset
that is typecheck, lint and a production build, after which it starts the
build and requests every route. With a Stripe key present it also confirms
each price id matches `ship.json`. Fix and rerun until it passes. Never
loosen a check to get past it. A later edit to anything in `stack.src` makes
the check stale, and `ship-today status` will say so.

### 6. Deploy

**Any other stack:** shipping is whatever layer 0 found: a store build, a
release with installers, a registry publish. All of it is public, so it is
covered by the yes you got at the start.

```
ship-today deploy --confirm           # runs stack.ship.run
ship-today set url https://...        # the page where a stranger gets it
```

When shipping is not one command, do the steps from `STACK.md`, then set the
url. Prove it the way a stranger would: install it from that page on a clean
path and run the core loop.

**The preset:** ask first. Then:

```
ship-today deploy --confirm           # pushes .env.local to the linked Vercel project, deploys, records the url
ship-today stripe-webhook             # creates the endpoint, writes the signing secret
ship-today deploy --confirm           # again, so the host has the webhook secret
```

Vercel's terms allow its free Hobby plan for personal or non-commercial use
only. Building and testing there is fine; tell the person once that a product
taking real money needs a paid Vercel plan or another host (`deploy` prints
the same note).

If Vercel is not signed in, the person runs `! npx vercel login` once. Then
they add `<url>/auth/callback` to the Supabase redirect list (the script
prints the reminder; the MCP cannot change auth settings). Finish by signing
in on the live site and buying the paid plan with card `4242 4242 4242 4242`:
the plan on `/app` should change. That purchase is the real acceptance test.

### 7. Video (brag, then short videos)

The videos are how the bet gets asked of strangers, so they pitch the claim,
not the feature list. They use `DESIGN.md`'s palette, fonts and voice, so the
video looks like the product. Search the library first (`content-start` is free).

Run the **brag** skill from the product's repo; it reads the code and makes
the launch video. Brief it with `bet.claim`: open on the result, show the
real interface, one thing said. Then make **two or three short vertical
videos, each with a different hook** for the same claim
(`references/validate.md`, section 3). They are the cheapest test of which
angle lands. Keep each plan in `launch/content/<nn>-<slug>/`, draft the
posts, and let the person publish them. Then:

```
ship-today set launch.video <path to the mp4>
ship-today frames                     # stills for the Product Hunt gallery
```

### 8. Launch (Product Hunt MCP)

`ship-today launch-kit`, then follow `references/launch.md`. The launch is a draft
until the person picks a day and approves the preview. Never schedule on your
own judgement.

While the launch is a draft, list the other places the claim's people
already are (the library's `selling-launch-places`) and draft those posts
too. Product Hunt's visitors like new products for their own sake, so it is
one test, not the answer.

### 9. Validate

Read `references/validate.md`, sections 4 to 6. From the day it is public:

```
ship-today signal visitors=412 signups=38 paid=3 votes=120   # totals so far, read from the real sources
ship-today signal                                            # where the bet stands
ship-today verdict go|change|stop "one line why, with the numbers"
```

1. Take a reading on day 1, 3, 7 and the last day. Numbers come from the
   source (analytics, Stripe, the users table, the registry, Product Hunt's
   `get_launch` and `list_comments`), never from an estimate.
2. Read in order: did strangers arrive, did they understand, did they want
   it. Too few visitors is a reach problem: another video, another place.
   Do not judge the idea on it.
3. When the target is reached or the window closes, lay the numbers against
   the bet and recommend **go**, **change** or **stop** in a line. The person
   decides; record it with `ship-today verdict`. `change` files the bet and
   reopens the brief for a new one that changes one thing. A clear, cheap
   **stop** is a result, not a failure: say it plainly.

A run that stops at "launched" is not finished. If the session ends first,
`ship-today status` in the repo picks it up at this stage.

Once the product is live, offer to list it on the Shipped wall: with the
person's yes, call `add_to_wall` (name, https address, one-line tagline). It
needs their key; without one, give them the link the tool returns.

## Optional add-ons

None is needed. `ship-today addons` shows which are on for this machine and how
to add the rest. Use one when it is on; never stop a run to ask for one.

- **ElevenLabs** (narration for the video). If the ElevenLabs MCP is loaded,
  use it. Otherwise, with `ELEVENLABS_API_KEY` set,
  `ship-today voice "line" --out launch/voice-01.mp3` makes one line of
  narration. Write the script to complement the picture, not read it out.
  ElevenLabs' free plan is for non-commercial use only, so a product's video
  needs a paid plan there; say so once if the person is on the free one.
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
- The stack's toolchain is not installed: install it if that is one command,
  otherwise put it on the person's list and carry on with the research.
- skills.sh has nothing for a technology: `ship-today set stack.skills []` and
  work from the official docs. Never invent a skill name to install.
