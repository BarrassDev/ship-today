# Contributing

Thanks for helping. Ship Today is small on purpose, so the bar for a change is
"does this make a first product ship sooner".

## Setup

```
git clone https://github.com/BarrassDev/ship-today
cd ship-today
npm link            # puts `ship-today` on your PATH, running from this folder
ship-today doctor
```

There are no dependencies and no build step. The CLI is one file:
`skills/ship-today/scripts/ship.mjs`.

## Where things go

| Change | File |
| --- | --- |
| A step that needs no judgement | a command in `scripts/ship.mjs` |
| What the model does at a stage | `skills/ship-today/SKILL.md` |
| A trap in Next.js, Supabase or Stripe | `references/stack.md` |
| How any other stack is researched and recorded | `references/layer0.md` |
| Something every new product should start with | `templates/` |
| Support for another AI coding tool | the `AGENTS` table in `scripts/ship.mjs` |

## Before a pull request

```
node --check skills/ship-today/scripts/ship.mjs
ship-today new scratch-test --parent <a temp folder>
cd <a temp folder>/scratch-test && ship-today check
```

`check` must pass on a fresh scaffold. For a change to the stack recipe, also
run `ship-today new scratch-cli --stack rust,clap --kind cli` through
`skills`, `scaffold` and `check`. Keep pull requests to one change, and
say what you ran.

## Rules of the house

- Secrets never go through chat or into git.
- If a script can do it, the model should not.
- No new dependencies in the CLI.
