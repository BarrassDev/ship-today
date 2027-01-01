# Ship Today

This repository is the Ship Today skill and CLI. Any AI coding tool can use it.

## Using Ship Today to build a product

Read `skills/ship-today/SKILL.md` in full and follow it. Its `references/`
folder holds the rules for each service. Run the CLI with `npx ship-today
<command>`; `ship-today status` inside a product folder always says what comes
next. Scaffold products in their own folder, never inside this repository.

## Working on Ship Today itself

- The CLI is one zero-dependency file: `skills/ship-today/scripts/ship.mjs`.
- `templates/` is laid over a fresh `create-next-app`. A change there must
  still pass `ship-today check` on a new scaffold.
- Next.js is the built-in preset. Every other stack runs from the recipe in
  the product's `ship.json` (`stack`), filled in at layer 0
  (`references/layer0.md`). Do not add a template per framework.
- Put mechanical steps in the script, judgement in `SKILL.md`.
- See `CONTRIBUTING.md` for the checks to run.
