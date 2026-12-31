<div align="center">

<a href="https://ship-today-site.vercel.app">
  <img src="https://raw.githubusercontent.com/BarrassDev/ship-today/master/assets/icon.png" width="128" height="128" alt="Ship Today icon">
</a>

# Ship Today

**One idea in. One launched product out.**

A skill and CLI for AI coding tools that takes an idea all the way to a live,
paid, launched product, on your machine and your own accounts.

<p>
  <a href="https://ship-today-site.vercel.app"><img src="https://img.shields.io/badge/Website-ship--today-ff7a29?style=for-the-badge&logo=vercel&logoColor=white" alt="Website"></a>
  <a href="https://www.npmjs.com/package/ship-today"><img src="https://img.shields.io/badge/npx-ship--today-cb3837?style=for-the-badge&logo=npm&logoColor=white" alt="npm"></a>
  <a href="https://ship-today-site.vercel.app/shipped"><img src="https://img.shields.io/badge/Shipped-the%20wall-141414?style=for-the-badge" alt="The Shipped wall"></a>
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

[Its own website](https://ship-today-site.vercel.app), launch video and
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
▲ Ship Today  one idea in, one launched product out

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
| 2 | Scaffold | Next.js app with sign-in, pricing, checkout and a billing portal | `ship-today new` |
| 3 | Database | Tables with row level security, checked by Supabase's advisors | Supabase MCP |
| 4 | Payments | Products, prices and the webhook that grants the plan | Stripe MCP |
| 5 | Build | The one thing your product does, working end to end | the model |
| 6 | Check | Typecheck, lint, production build, a request to every page | `ship-today check` |
| 7 | Deploy | Live on your own Vercel account, keys pushed for you | `ship-today deploy` |
| 8 | Launch | Launch video, gallery stills, Product Hunt draft | brag, `ship-today launch-kit` |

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
| Product | `new <slug>` | Scaffolds the app, links the Vercel project, first commit |
| | `status` | The eight stages and the next step |
| | `set <path> <value>` | Edits `ship.json` (`plans.pro.stripePriceId price_...`) |
| | `supabase <ref> <url> <key>` | Pins the product to its Supabase project |
| | `vercel` | Links an existing folder to its Vercel project |
| | `env` | Which keys are set and where each comes from, never the values |
| Ship | `check` | Typecheck, lint, build, smoke test |
| | `deploy --confirm` | Pushes keys to Vercel and deploys to production |
| | `stripe-webhook` | Creates the webhook endpoint and stores its secret |
| Launch | `voice "text"` | ElevenLabs narration for the video |
| | `frames` | Gallery stills from the launch video |
| | `launch-kit` | The Product Hunt fields, from `ship.json` |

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
  references/stack.md         Supabase, Stripe and Next.js rules and traps
  references/launch.md        the video and Product Hunt
```

Three rules hold it together:

1. **If a script can do it, the model does not.** Fewer tokens, same result every time.
2. **One core loop.** A first version does one thing, with three features at most.
3. **Secrets never pass through chat.** You paste keys into `.env.local`; the CLI refuses them as arguments.

## Shipped something?

Add it to [the wall](https://ship-today-site.vercel.app/shipped). It is free.

## Contributing

Issues and pull requests are welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md). Security reports go through
[SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE)

<div align="center">
  <sub><a href="https://ship-today-site.vercel.app">ship-today-site.vercel.app</a></sub>
</div>
