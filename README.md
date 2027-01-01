<div align="center">

<a href="https://ship-today.dev">
  <img src="https://raw.githubusercontent.com/BarrassDev/ship-today/master/assets/icon.png" width="128" height="128" alt="Ship Today icon">
</a>

# Ship Today

**One idea in. One real answer out.**

A skill and CLI for AI coding tools that takes an idea all the way to a live,
launched product and a real answer on whether anyone wants it, on your
machine and your own accounts.

<p>
  <a href="https://ship-today.dev"><img src="https://img.shields.io/badge/Website-ship--today-ff7a29?style=for-the-badge&logo=vercel&logoColor=white" alt="Website"></a>
  <a href="https://www.npmjs.com/package/ship-today"><img src="https://img.shields.io/badge/npx-ship--today-cb3837?style=for-the-badge&logo=npm&logoColor=white" alt="npm"></a>
  <a href="https://ship-today.dev/shipped"><img src="https://img.shields.io/badge/Shipped-the%20wall-141414?style=for-the-badge" alt="The Shipped wall"></a>
</p>

<p>
  <a href="https://www.npmjs.com/package/ship-today"><img src="https://img.shields.io/npm/v/ship-today?color=ff7a29&label=npm" alt="npm version"></a>
  <a href="https://github.com/BarrassDev/ship-today/actions/workflows/ci.yml"><img src="https://github.com/BarrassDev/ship-today/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT licence"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2020-339933?logo=node.js&logoColor=white" alt="Node 20 or newer">
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen" alt="No dependencies">
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-ff7a29" alt="PRs welcome"></a>
  <a href="https://github.com/BarrassDev/ship-today/stargazers"><img src="https://img.shields.io/github/stars/BarrassDev/ship-today?style=social" alt="GitHub stars"></a>
</p>

```
npx ship-today "a habit tracker for dog owners"
```

<img src="https://raw.githubusercontent.com/BarrassDev/ship-today/master/assets/demo.gif" width="720" alt="Ship Today in 20 seconds">

</div>

---

App builders stop at the app. Ship Today keeps going: sign-in, payments,
deploy, a launch video and a Product Hunt draft. A script runs every step that
needs no judgement, and the model does the rest.

## One command

```
npx ship-today "a habit tracker for dog owners"
```

That is the whole start. On a first run it asks which AI tool you use and
signs you in to your services. Then it opens that tool in the folder you are
in, and your AI runs the sequence from there: it checks the idea, makes the
product folder, asks you one round of questions, and carries on through
build, deploy, launch and the verdict. It stops only for sign-ins, pasted
keys and the launch day. `ship-today resume` picks a product back up.

## Prompt to validation

The product is not the goal. The answer is. Every run follows one line:

```
idea -> bet -> smallest product that can test it -> video, Product Hunt, short videos -> count -> verdict
```

- **The questions** come first: one round about the product and its look,
  each with a suggested answer. They produce a `DESIGN.md` (colours, type,
  voice) that every screen, page, image and video then follows.
- **The bet** is written before any code: who will do what, the one number
  that proves it, how many, by when. "Pub quiz hosts will pay $9 a month: 10
  paid in 14 days."
- **The build** is only what the bet needs: the core loop, the pitch, the way
  to pay or sign up, and the count.
- **The launch is the test.** A launch video, two or three short videos with
  different hooks, and Product Hunt put the claim in front of strangers.
- **The verdict.** `ship-today signal` records the real numbers against the
  bet, and you decide: go, change one thing and ask again, or stop. Upvotes
  and views are counted as reach, never as proof.

## Any stack

Say what you want it built with and that is what you get:

```
npx ship-today "a Tauri desktop app that renames photos by date"
npx ship-today "an Expo app for tracking plant watering"
npx ship-today "a Go CLI that finds dead links in markdown"
```

Before it writes any product code it does **layer 0**: it reads the stack's
current docs, and finds and installs the skills written for that stack from
[skills.sh](https://skills.sh), each one security-audited on the way in. What
it learns goes into `STACK.md` and a recipe in `ship.json` that the check and
ship steps run from. Name no stack and a web product gets Next.js, Supabase
and Stripe, ready-wired.

It also tells you which services the product needs (data, sign-in, payments,
hosting, email, analytics, error reports), one pick each with the reason, and
connects the ones you say yes to: `ship-today connect` opens each sign-in in
your browser, no keys to copy. Nineteen are built in and any other hosted MCP
server can be added with `--mcp`.

[Its own website](https://ship-today.dev), launch video and
Product Hunt draft were made by Ship Today running on itself.

## Contents

- [Quick start](#quick-start)
- [What it does](#what-it-does)
- [Works with your AI tool](#works-with-your-ai-tool)
- [Commands](#commands)
- [What you need](#what-you-need)
- [Optional extras](#optional-extras)
- [How it is built](#how-it-is-built)
- [Contributing](#contributing)

## Quick start

```bash
npx ship-today "a habit tracker for dog owners"
```

That installs the skill if it is missing and opens your AI tool on the idea.
You are asked once, up front, for the go-aheads that cost money or go public.
Then it runs.

First time? Run it with nothing after it for the guided setup:

```bash
npx ship-today
```

```
▲ Ship Today  one idea in, one real answer out

✔ Which AI coding tool do you use? Claude Code
? Which services will your products use?  space to tick, a for all, enter to confirm
❯ ◉ Supabase      database and sign-in
  ◉ Stripe        payments
  ◉ Vercel        hosting and deploys
  ◉ Product Hunt  the launch
  ◯ GitHub        a repo for the code
  ◯ ElevenLabs    narration for the launch video
```

It then goes through the services you ticked one at a time: signs you in,
connects each one's MCP server to your tool, and finishes by asking what you
want to ship. Services you leave out are skipped as stages, so a product with
no Stripe has no payments step. Every new product gets the right local MCP
file for your tool (`.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`,
`.gemini/settings.json`, `.codex/config.toml` or `opencode.json`).

Prefer to install it and keep it?

```bash
npm install -g ship-today       # the CLI, on your PATH
ship-today doctor               # checks this machine
ship-today "your idea"
```

Or as a Claude Code plugin:

```
/plugin marketplace add BarrassDev/ship-today
/plugin install ship-today@ship-today
```

Then say `/ship-today your idea` in any Claude Code session.

## What it does

| # | Stage | What happens | Done with |
| --- | --- | --- | --- |
| 1 | Idea check | Looks at what already exists and picks the angle | Product Hunt MCP |
| 2 | Scaffold | Next.js app with sign-in, pricing, checkout and a billing portal, or an empty repo for any other stack | `ship-today new` |
| | Questions | One round with you about the product and its look, then a `DESIGN.md` every later stage follows | `ship-today questions`, `ship-today design` |
| 3 | Layer 0 | Researches the stack the idea calls for and installs the skills written for it | `ship-today skills`, `ship-today scaffold` |
| 4 | Database | Tables with row level security, checked by Supabase's advisors | Supabase MCP |
| 5 | Payments | Products, prices and the webhook that grants the plan | Stripe MCP |
| 6 | Build | The one thing your product does, working end to end | the model |
| 7 | Check | The stack's own checks: for Next.js, typecheck, lint, production build, a request to every page | `ship-today check` |
| 8 | Deploy | Live on your own Vercel account, keys pushed for you; other stacks ship their own way (a release, a store build, a registry) | `ship-today deploy` |
| 9 | Launch | Launch video, short videos, gallery stills, Product Hunt draft | brag, `ship-today launch-kit` |
| 10 | Validate | Counts the signal against the bet written at the start, and records go, change or stop | `ship-today signal`, `ship-today verdict` |

A product's state lives in `ship.json` in its own repo. `ship-today status`
reads it and always says what comes next, so a run can stop and pick up again
in any session.

## Works with your AI tool

Ship Today is one `SKILL.md` and one CLI. Claude Code loads the skill
natively; every other tool gets a small wrapper file that points it at the
same skill.

| Tool | Start from a terminal | Or add the wrapper to a folder | Wrapper file |
| --- | --- | --- | --- |
| **Claude Code** | `ship-today "idea"` | `ship-today install` | native skill |
| **OpenAI Codex CLI** | `ship-today "idea" --agent codex` | `ship-today agents codex` | `AGENTS.md` |
| **Gemini CLI** | `ship-today "idea" --agent gemini` | `ship-today agents gemini` | `GEMINI.md` |
| **Cursor** | `ship-today "idea" --agent cursor` | `ship-today agents cursor` | `.cursor/rules/ship-today.mdc` |
| **OpenCode** | `ship-today "idea" --agent opencode` | `ship-today agents opencode` | `AGENTS.md` |
| **GitHub Copilot** | | `ship-today agents copilot` | `.github/copilot-instructions.md` |
| **Windsurf** | | `ship-today agents windsurf` | `.windsurf/rules/ship-today.md` |
| **Cline** | | `ship-today agents cline` | `.clinerules/ship-today.md` |
| **Aider** | | `ship-today agents aider` | `CONVENTIONS.md` |

`ship-today agents all` writes every wrapper at once. Existing files are
added to, never replaced.

Claude Code is the tool Ship Today is built and tested on. The others use the
same instructions, and need the Supabase, Stripe and Product Hunt MCP servers
connected in that tool. If something is off in yours,
[open an issue](https://github.com/BarrassDev/ship-today/issues).

## Commands

```
ship-today "an idea"            start a product
ship-today status               where this product is and what comes next
ship-today help                 everything
```

| Group | Command | What it does |
| --- | --- | --- |
| Setup | `setup` | Guided: pick your tool and services, sign in to each |
| | `install` | Puts the skill where Claude Code finds it |
| | `doctor` | Checks Node, git, Vercel sign-in and the optional tools |
| | `addons` | Shows which optional extras this machine has |
| | `agents` | Adds Ship Today to other AI coding tools |
| Start | `"an idea"` | The one command: sets up on a first run, then your AI tool runs everything |
| | `resume` | Opens your AI tool on the product in this folder and carries on |
| Product | `new <slug>` | Scaffolds the app, links the Vercel project, first commit (`--stack rust,tauri` for any other stack) |
| Stack | `skills` | The best-known skills on skills.sh for each technology in the stack |
| | `services` | The services that connect in one step, by what each is for |
| | `connect <name ...>` | Adds services to the product and signs in to each in the browser |
| | `skills add <source@skill>` | Installs a skill into the product, audited |
| | `scaffold "<command>"` | Runs a stack's own generator into the repo |
| | `status` | The stages and the next step |
| | `set <path> <value>` | Edits `ship.json` (`plans.pro.stripePriceId price_...`) |
| | `supabase <ref> <url> <key>` | Pins the product to its Supabase project |
| | `vercel` | Links an existing folder to its Vercel project |
| | `env` | Which keys are set and where each comes from, never the values |
| Ship | `check` | The stack's checks (Next.js: typecheck, lint, build, smoke test) |
| | `deploy --confirm` | Pushes keys to Vercel and deploys to production, or runs the stack's ship command |
| | `stripe-webhook` | Creates the webhook endpoint and stores its secret |
| Launch | `voice "text"` | ElevenLabs narration for the video |
| | `frames` | Gallery stills from the launch video |
| | `launch-kit` | The Product Hunt fields, from `ship.json` |
| Ask | `questions` | The one round of questions, and which are still open |
| | `answer <key> "<value>"` | Records an answer |
| | `design` | Starts `DESIGN.md`, then checks it and exports its tokens |
| Validate | `signal visitors=412 paid=3` | Records totals so far and shows where the bet stands |
| | `verdict go\|change\|stop "why"` | Records the decision; `change` opens a new bet |

## What you need

- An AI coding tool (Claude Code recommended), Node 20 or newer, npm and git
- Accounts: [Supabase](https://supabase.com), [Stripe](https://stripe.com),
  [Vercel](https://vercel.com), and [Product Hunt](https://www.producthunt.com) to launch
- MCP servers connected in your tool:

  | Server | Address |
  | --- | --- |
  | Supabase | `https://mcp.supabase.com/mcp` |
  | Stripe | `https://mcp.stripe.com` |
  | Product Hunt | `https://mcp.producthunt.com/mcp` |
  | Vercel (optional) | `https://mcp.vercel.com` |

- One sign-in you do yourself: `npx vercel login`

`ship-today doctor` tells you what is missing.

## Optional extras

`ship-today addons` shows what this machine has.

| Extra | What it adds |
| --- | --- |
| brag plugin | The launch video |
| ElevenLabs | Narration for the video: `ship-today voice`, or the ElevenLabs MCP |
| [caveman](https://github.com/JuliusBrussee/caveman) | Shorter replies during a run, fewer tokens |
| ffmpeg | Gallery stills from the video |
| Stripe CLI | Local webhook testing |

## How it is built

```
package.json                  the npx entry
.claude-plugin/               Claude Code plugin and marketplace entry
AGENTS.md  CLAUDE.md  GEMINI.md   instructions for AI tools opening this repo
assets/                       icon, banner, demo
skills/ship-today/
  SKILL.md                    the stages
  scripts/ship.mjs            the CLI: one file, no dependencies
  templates/                  files laid over a fresh create-next-app
  references/questions.md     the questions phase and DESIGN.md
  references/validate.md      the bet, the tests, the count and the verdict
  references/layer0.md        how a stack is researched and its skills collected
  references/stack.md         Supabase, Stripe and Next.js rules and traps
  references/launch.md        the video and Product Hunt
```

Three rules hold it together:

1. **If a script can do it, the model does not.** Fewer tokens, same result every time.
2. **One core loop.** A first version does one thing, with three features at most.
3. **Secrets never pass through chat.** You paste keys into `.env.local`; the CLI refuses them as arguments.

## Shipped something?

Add it to [the wall](https://ship-today.dev/shipped). It is free.

## Contributing

Issues and pull requests are welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through
[SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE)

<div align="center">
  <sub><a href="https://ship-today.dev">ship-today.dev</a></sub>
</div>
