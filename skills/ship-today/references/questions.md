# The questions phase

One round with the person, right after the idea check and before anything is
researched or built. It does two jobs: it gets the facts only they have, and
it fixes the product's look in `DESIGN.md` so every screen, page, image and
video that follows is in the same style.

This is the only time the person is interviewed. After it, the run asks for
nothing but sign-ins, pasted keys, and the launch day.

## 1. Ask

```
ship-today questions                    # the fourteen questions, and which are still open
ship-today answer <key> "<value>"       # record one
```

| Group | Key | Feeds |
| --- | --- | --- |
| product | `who`, `today`, `loop` | audience, the pitch, `coreLoop` |
| product | `proof` | the bet: signal, target, days (`references/validate.md`) |
| product | `price`, `never` | plans, what goes in `later` |
| look | `feel`, `like`, `colour`, `mode`, `voice` | `DESIGN.md`, the copy, the videos |
| go-aheads | `spend`, `public`, `live` | what you may do without asking again |

How to ask:

- **Do not ask what you already know.** Read the prompt and the idea check
  first and record those answers straight away. A prompt that says "a $9 a
  month tool for pub quiz hosts" has answered `who` and `price`.
- **Offer an answer with every question.** Each one comes with your proposed
  default, so the person can say "yes to all" and be done in one reply.
  "Three words for the feel? I would say: calm, exact, a little playful."
- **One round, three short groups**: product, look, go-aheads. Where the tool
  has a choice prompt, use it, with your default first. Never drip questions
  across the run.
- **"You pick" is an answer.** Record what you picked, marked as yours:
  `ship-today answer colour "my pick: deep green #1f6f4a"`.
- **If `who` or `loop` cannot be answered, stop there.** The idea is not
  ready, and no design will fix that. Say so.
- Record the go-aheads exactly as given. A no to `public` means the run ends
  at the check stage with everything ready to ship; a no to `spend` means
  free tiers only.

The answers are the source for the brief. At the brief stage, fill
`audience`, `coreLoop`, `plans` and the `bet` from them rather than asking
again.

## 2. Write DESIGN.md

```
ship-today design          # first run: starts DESIGN.md with every field to fill
ship-today design          # after filling: checks it and writes design/tokens.css
```

`DESIGN.md` is Google's open format for telling coding agents what a product
looks like: design tokens in the front matter (exact values), and short prose
sections under it (why, and how to apply them). The starter has the right
shape; your work is the values.

Fill it from the `look` answers:

- **`feel`** becomes the Overview: two or three sentences a stranger could
  design from. Three adjectives are a start, not a brief: say what they mean
  here ("calm: one accent colour, no gradients, plenty of air").
- **`like`**: if they named a product or site, look at it and take its
  *decisions* (dense or airy, sharp or round, one accent or several), not
  its colours or its logo. Say in the Overview what was borrowed.
- **`colour`**: their colour is `accent`. Build the rest around it: a near
  black for `primary`, an off-white for `neutral`, a `muted` and a `line`.
  One accent. A second one needs a reason.
- **`mode`**: tokens describe one mode. For "both", write the light values
  and add the dark ones as their own tokens (`primary-dark`, `neutral-dark`)
  with a line in Colors saying which pairs with which.
- **`voice`** goes in the Overview and in the Do's and Don'ts: it governs
  button labels, empty states, the landing page and the video script.
- **Typography**: two faces at most, both free to use and available to the
  stack (a Google font on the web, the platform font on a phone). Name real
  fonts, never "a modern sans".
- **Components**: the button, the card and the input are enough for a first
  version. Refer to tokens (`{colors.accent}`), never repeat a hex value.
- **Do's and Don'ts**: three of each, specific enough to settle an argument
  ("Do: one filled button per screen. Don't: shadows on cards.").

The library's `ui` shelf has recipes for the common component libraries, and
`search_library` with a few words about the look is worth doing before
choosing fonts and a palette.

`ship-today design` runs the format's own linter. Errors fail it, and so does
any text and background pair under the WCAG AA contrast ratio: a button
nobody can read is not a style. Fix and rerun until it passes. It then writes
`design/tokens.css` (Tailwind theme CSS on the Next.js preset, plain CSS
variables elsewhere; `--export` picks another format), which the app imports
so the code and the file cannot drift apart.

Show the person the finished file's Overview and palette in three or four
lines. They can change anything now in one reply. After that it is settled.

## 3. Keep to it

From here every stage reads `DESIGN.md` first:

| Stage | What follows it |
| --- | --- |
| Build | Every screen and the landing page use the tokens; no new colours, fonts or radii in the code. |
| Video | Brief brag with the palette, the fonts and the voice, so the video looks like the product. |
| Launch | The thumbnail, gallery images and short videos use the same palette and type. |
| Later | A change of look is a change to `DESIGN.md` first, then `ship-today design`, then the code. |

Editing `DESIGN.md` reopens this stage until `ship-today design` passes
again. That is deliberate: the file is the single source, and nothing else
gets to disagree with it.
