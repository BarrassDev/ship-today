# Ship Today

One idea in, one launched product out. A Claude Code skill with a CLI around it.

```
npx ship-today "a habit tracker for dog owners"
```

That installs the skill if it is missing and opens Claude Code on the idea.
From there:

| Stage | Done with |
| --- | --- |
| Idea check | Product Hunt MCP |
| Scaffold | `ship-today new` (Next.js, sign-in, billing, base schema) |
| Database | Supabase MCP |
| Payments | Stripe MCP |
| Build | Claude: the one core loop and the landing page |
| Check | `ship-today check` (typecheck, lint, build, smoke test) |
| Deploy | `ship-today deploy`, `ship-today stripe-webhook` |
| Video | the brag skill, `ship-today frames` |
| Launch | `ship-today launch-kit`, Product Hunt MCP |

Everything that needs no judgement is in one script (Node 20+, no
dependencies). A product's state is `ship.json` in its own repo, and
`ship-today status` always says what comes next.

## Commands

```
ship-today "an idea"     start a product in Claude Code
ship-today status        where this product is and what comes next
ship-today help          everything else

setup     install, doctor, addons
product   new, status, set, done, supabase, vercel, env
ship      check, deploy, stripe-webhook
launch    voice, frames, launch-kit
```

## Needs

- Claude Code, Node 20 or newer, npm, git
- MCP servers: Supabase (`https://mcp.supabase.com/mcp`), Stripe
  (`https://mcp.stripe.com`), Product Hunt (`https://mcp.producthunt.com/mcp`)
- The brag plugin, for the launch video
- A Vercel account, signed in once with `npx vercel login`. `ship-today new`
  then makes and links the Vercel project as part of the scaffold, and adds
  the Vercel MCP (`https://mcp.vercel.com`) to the product's `.mcp.json`

## Optional

`ship-today addons` shows what this machine has.

- **ElevenLabs**: narration for the launch video (`ship-today voice`, or the
  ElevenLabs MCP)
- **caveman**: shorter replies during a run
- **ffmpeg**: gallery stills from the video
- **Stripe CLI**: local webhook testing

## Layout

```
package.json                  the npx entry
.claude-plugin/plugin.json    the Claude Code plugin
skills/ship-today/
  SKILL.md                    the stages
  scripts/ship.mjs            the CLI
  templates/                  files laid over a fresh create-next-app
  references/stack.md         Supabase, Stripe and Next.js rules and traps
  references/launch.md        brag and Product Hunt
```
