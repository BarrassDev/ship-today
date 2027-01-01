# Prompt to validation

The product is not the goal. The goal is an answer: does anyone want this?
The first version exists to get that answer cheaply, and the launch, the
video and the short videos are how the question gets asked. Everything in a
run is judged by one test: does it help get a true answer sooner?

```
idea -> bet -> smallest product that can test the bet -> in front of strangers -> count -> verdict
```

## 1. The bet (written at the brief, before any product code)

`bet` in `ship.json`, four fields:

| Field | What it is | Example |
| --- | --- | --- |
| `claim` | Who will do what, in one sentence | "Pub quiz hosts will pay $9 a month for a quiz built in ten minutes." |
| `signal` | The one countable thing that proves it | `paid` |
| `target` | How many | `10` |
| `days` | Within how long after it goes public | `14` |

**Pick the strongest signal the first version can collect.** From strongest
to weakest:

1. Money paid.
2. A card entered or a pre-order.
3. An email address given to be told when it is ready.
4. An install, or the core loop run once.
5. A reply, a comment, a "how do I get this".
6. An upvote, a like, a view.

The bottom line measures reach, not wanting. Upvotes and views are never the
bet's signal: record them, but they answer "did people see it", not "do
people want it". A free product bets on line 3 or 4, and says so.

**The target is the person's, and it is fixed.** Propose a number and a
window, say it is a judgement and not a benchmark, and let them change it
now. Make it a small whole number ("10 paid in 14 days"), not a rate: on a
few hundred visitors a rate is noise. Once it is written it does not move.
A target lowered after the numbers come in is not a test.

**If you cannot write the claim, the idea is not ready.** "People" is not a
who and "use it" is not a what. Say so at the brief rather than building
around the hole.

## 2. Scope follows the bet

A first version has exactly four parts:

1. **The core loop**, working end to end for a stranger.
2. **The pitch**: one page that says who it is for and shows the loop.
3. **The way to give the signal**: the checkout, the sign-up, the install
   command. One, obvious, and working on the live product.
4. **The count**: every number in section 4 can be read on the day.

The test for anything else: *would the bet be untestable without it?* If
not, it goes in `ship.json` under `later`. Settings, teams, a second plan,
dark mode and an admin page all fail it. So does polish on a screen a
stranger never reaches.

## 3. Asking the question

Each of these puts the claim in front of strangers. They answer different
things, so use more than one.

| Test | What it tells you | What it cannot |
| --- | --- | --- |
| **Launch video** (brag) | Whether the pitch is clear in under a minute; it is also the Product Hunt video | Nothing alone: it needs somewhere to be seen |
| **Product Hunt launch** | A burst of strangers in a day, and written comments saying why or why not | Its visitors like new products for their own sake: strong there is weaker elsewhere |
| **Short videos** (vertical, 25 to 30 s) | Which *angle* lands with people who were not looking for it: each video tests one hook | Views alone say nothing about wanting |
| **Other places** (directories, communities where the problem is discussed) | Whether the people named in the claim respond, not just launch watchers | Slow: days, not hours |
| **One to one** (ten messages to people who have the problem) | The reason behind a no, in their words | Scale |

Rules for the videos:

- **Make two or three short videos, each with a different hook** for the same
  claim. They are the cheapest test there is: the one that holds people is
  the angle for the page, the tagline and the next video.
- Every video is for someone who has never heard of the product. It shows
  the product doing its job on the real interface in the first eight
  seconds, says one thing, and ends on one ask with the address.
- The library's `content-start` entry has the five-line check every short
  video must pass, and `content-hooks`, `content-feature-videos` and
  `content-scorecard` go further. Search the library before writing a hook.
- Draft the posts. The person publishes them, and picks the launch day.

The order that wastes least: video first (it forces the pitch into one
sentence), then the short videos, then Product Hunt with the comments you
can already answer, then the other places while the window is open.

## 4. Counting

Set this up before anything goes public. A launch that was not counted has
to be run again.

| Number | Where it comes from |
| --- | --- |
| `visitors` | The host's analytics, or PostHog (recommend one at layer 0 whenever the product has a page) |
| `signups` | A count on the users table (check the Supabase project ref first) |
| `paid` | Stripe: successful payments or active subscriptions |
| `installs` | The registry, the store, or the release's download count |
| `votes`, `comments` | Product Hunt: `get_launch`, `list_comments`, `get_launch_day_timeline` |
| `views` | Each platform's own figure for each short video |

```
ship-today signal visitors=412 signups=38 paid=3 votes=120     # totals so far, not today's
ship-today signal                                              # where the bet stands
```

Readings are running totals. The window opens with the first reading, or
`--started 2027-01-05` for the day it went public. Take one on day 1, day 3,
day 7 and the last day. Only numbers you read from the source: never an
estimate, never a number the person has not seen.

## 5. Reading it

Read in this order, and stop at the first line that fails:

1. **Did strangers arrive?** Under about a hundred visitors is not an
   answer to anything. That is a reach problem: another video, another
   place, the ten messages. Do not judge the idea on it.
2. **Did they understand?** Plenty of visitors and almost no signal: read
   every comment and reply first. If they describe a different product from
   the one you built, the pitch is wrong, not the idea.
3. **Did they want it?** They understood and did not act: that is the real
   no. The price, the who, or the promise is off.
4. **Did it hold?** The target was reached inside the window.

Comments say why. Counts say whether. A verdict needs both.

## 6. The verdict

The person decides. You lay out the numbers against the bet and recommend
one of three, in a line:

```
ship-today verdict go "11 paid of 10 in 9 days, 2.4 per 100 visitors"
ship-today verdict change "640 visitors, 2 paid; every comment asked for team quizzes"
ship-today verdict stop "700 visitors from the right people, 0 sign-ups, no replies"
```

- **go**: the bet held. Now build from `later`, starting with whatever the
  comments asked for most.
- **change**: keep the product, test a different bet. The old bet is filed
  under `bets` and the brief opens again. Change **one** thing: who it is
  for, what it promises, or what it costs. Then a new video and a new round
  of posts: the launch itself does not repeat, the asking does.
- **stop**: a cheap, clear no is the result this was built to produce. Say
  what was learned in the line, leave the repo as it is.

Never call reach validation, never move the target, and never soften a no
into "promising". If the numbers are too thin to say, the verdict is not due
yet: get more people in front of it.
