#!/usr/bin/env node
// Ship Today: every deterministic step of prompt-to-product, so the model only
// spends tokens on the parts that need judgement. Zero dependencies.
//
//   npx ship-today "an idea"          start a product in Claude Code
//   npx ship-today <command> [args]   run inside the product repo (or pass --dir)
//   npx ship-today help               the commands
import { spawnSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATES = path.join(SKILL, "templates");
const WIN = process.platform === "win32";

const argv = process.argv.slice(2);
const flags = {};
const args = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("--")) {
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) flags[a.slice(2)] = true;
    else flags[a.slice(2)] = argv[++i];
  } else args.push(a);
}
const command = args.shift();

// ---------- small helpers ----------
const out = (s = "") => process.stdout.write(s + "\n");
const fail = (s) => {
  process.stderr.write(`ship-today: ${s}\n`);
  process.exit(1);
};
const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n");
const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function sh(cmd, opts = {}) {
  // One shell string, so npx/npm (.cmd shims on Windows) resolve the same everywhere.
  const r = spawnSync(cmd, { shell: true, encoding: "utf8", stdio: opts.quiet ? "pipe" : "inherit", ...opts });
  return { ok: r.status === 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}
const has = (bin) => sh(WIN ? `where ${bin}` : `command -v ${bin}`, { quiet: true }).ok;

// What `new` adds to the preset's next.config.ts. A fuller content security policy is the check stage's job.
const NEXT_HEADERS = `  // Sent with every response: other sites cannot frame the pages, and browsers do not guess file types.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        ],
      },
    ];
  },
`;

// ---------- Vercel ----------
const vercel = (rest, opts = {}) => sh(`npx --yes vercel ${rest}`, { timeout: 120000, ...opts });
// The signed-in account name, or "" (never prompts: stdin is closed).
function vercelUser() {
  const r = vercel("whoami", { stdio: ["ignore", "pipe", "pipe"], timeout: 60000 });
  return r.ok ? r.stdout.trim().split(/\r?\n/).pop() : "";
}
// Make (or find) the Vercel project for this repo and link the folder to it. Nothing goes public.
function vercelLink(r) {
  const m = load(r);
  const who = vercelUser();
  if (!who) {
    out("vercel: not signed in. A person runs `npx vercel login` once (`! npx vercel login`), then `ship-today vercel`.");
    return false;
  }
  if (!vercel(`link --yes --project ${m.slug}`, { cwd: r, quiet: true }).ok) {
    out(`vercel: could not link project ${m.slug} as ${who}`);
    return false;
  }
  m.vercel = { project: m.slug, account: who };
  save(r, m);
  out(`vercel: linked project ${m.slug} (${who})`);
  return true;
}

function findRoot() {
  for (let d = process.cwd(); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, "ship.json"))) return d;
    if (path.dirname(d) === d) return null;
  }
}
function root() {
  if (flags.dir) return path.resolve(String(flags.dir));
  let d = process.cwd();
  for (;;) {
    if (fs.existsSync(path.join(d, "ship.json"))) return d;
    const up = path.dirname(d);
    if (up === d) fail("no ship.json here or above. Run `ship-today new <slug>` first, or pass --dir.");
    d = up;
  }
}
const mvpPath = (r) => path.join(r, "ship.json");
const load = (r) => readJson(mvpPath(r));
const save = (r, m) => writeJson(mvpPath(r), m);

// ---------- .env.local ----------
// The Next.js preset is the built-in stack; anything else carries its own recipe in ship.json `stack`.
const isNext = (m) => !m.stack || m.stack.preset === "next";
// Prefix the framework wants on env values the client may read (EXPO_PUBLIC_, VITE_, ...).
const pub = (m) => m.stack?.envPrefix ?? "NEXT_PUBLIC_";
const envKeys = (m) => [
  { key: `${pub(m)}SUPABASE_URL`, from: "Supabase MCP get_project_url, then `ship-today supabase <ref> <url> <key>`" },
  { key: `${pub(m)}SUPABASE_PUBLISHABLE_KEY`, from: "Supabase MCP get_publishable_keys, then `ship-today supabase <ref> <url> <key>`" },
  { key: "SUPABASE_SECRET_KEY", human: true, paid: true, from: (m) => `a person pastes it into .env.local from https://supabase.com/dashboard/project/${m.supabase?.projectRef || "<ref>"}/settings/api-keys (secret key)` },
  { key: "STRIPE_SECRET_KEY", human: true, paid: true, from: "a person pastes it into .env.local from https://dashboard.stripe.com/test/apikeys (sk_test_... first)" },
  { key: "STRIPE_WEBHOOK_SECRET", paid: true, from: "`ship-today stripe-webhook <deployed url>` makes the endpoint and writes it" },
];
const envFile = (r) => path.join(r, ".env.local");
function readEnv(r) {
  const env = {};
  if (!fs.existsSync(envFile(r))) return env;
  for (const line of fs.readFileSync(envFile(r), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}
function setEnv(r, pairs) {
  let text = fs.existsSync(envFile(r)) ? fs.readFileSync(envFile(r), "utf8") : "";
  for (const [k, v] of Object.entries(pairs)) {
    const re = new RegExp(`^${k}=.*$`, "m");
    text = re.test(text) ? text.replace(re, `${k}=${v}`) : `${text.replace(/\n*$/, "\n")}${k}=${v}\n`;
  }
  fs.writeFileSync(envFile(r), text);
}

// ---------- stages ----------
const paidPlans = (m) => (m.plans ?? []).filter((p) => p.price > 0);
function briefProblems(m) {
  const p = [];
  if (!m.name) p.push("name");
  if (!m.tagline) p.push("tagline");
  else if (m.tagline.length > 60) p.push(`tagline is ${m.tagline.length} chars (keep it to 60)`);
  if (!m.description) p.push("description");
  if (!m.audience) p.push("audience");
  if (!m.coreLoop) p.push("coreLoop (the one thing a user does, in a sentence)");
  if (!(m.features ?? []).length) p.push("features (3 at most for a first version)");
  else if (m.features.length > 3) p.push(`features has ${m.features.length}; cut to 3`);
  if (m.bet) {
    if (!m.bet.claim) p.push("bet.claim (who will do what, in one sentence: the thing this launch tests)");
    if (!m.bet.signal) p.push("bet.signal (the one countable thing that proves it: paid, signups, installs)");
    if (!(m.bet.target > 0)) p.push("bet.target (how many within bet.days, agreed with the person before launch)");
  }
  if (!(m.plans ?? []).length) p.push("plans (at least one, price 0 is fine)");
  for (const pl of m.plans ?? []) {
    if (!pl.key || !pl.name || typeof pl.price !== "number") p.push(`plan ${pl.key || "?"} needs key, name, price (minor units)`);
    if (!["month", "year", "once"].includes(pl.interval)) p.push(`plan ${pl.key || "?"} interval must be month, year or once`);
  }
  return p;
}
// Layer 0: what the product is built with, settled before anything is built.
function stackProblems(m, r) {
  const k = m.stack;
  if (!k) return []; // a product from before stacks: the Next.js preset, nothing to settle
  const p = [];
  if (!(k.tech ?? []).length) p.push("stack.tech (the technologies the prompt calls for, e.g. [\"rust\",\"tauri\"])");
  if (!k.systems) p.push("systems: recommend the services this product needs (`ship-today services`), get one yes, then `ship-today connect <name ...>` (or `ship-today connect none`)");
  if (!Array.isArray(k.skills)) p.push("skills: `ship-today skills`, then `ship-today skills add <source@skill ...>` (or `ship-today set stack.skills []` when none is worth having)");
  if (!isNext(m)) {
    if (!fs.existsSync(path.join(r, "STACK.md"))) p.push("STACK.md (what the research found: versions, commands, traps; see references/layer0.md)");
    if (!k.scaffold) p.push("`ship-today scaffold \"<command>\"` (the stack's own generator, non-interactive)");
  }
  if (!(k.checks ?? []).length) p.push("stack.checks ([{ name, run }] in order: format, lint, types, tests, build)");
  for (const c of k.checks ?? []) if (!c.name || !c.run) p.push("every stack.checks entry needs name and run");
  if (!k.ship?.how) p.push("stack.ship.how (one line: how it reaches people) and stack.ship.run (the command, when there is one)");
  return p;
}
// The questions phase: one round with the person before anything is built. Every key ends up with a
// value: what the prompt already said, what the person answered, or the default they agreed to.
const QUESTIONS = [
  ["product", "who", "Who is it for? A job or a situation, not \"everyone\".", "audience, bet.claim"],
  ["product", "today", "What do they do today instead?", "the pitch, the landing page"],
  ["product", "loop", "What is the one thing it must do on day one?", "coreLoop, features"],
  ["product", "proof", "What would convince you people want it? (for example: 10 paying within 14 days)", "bet.signal, bet.target, bet.days"],
  ["product", "price", "Will it charge, and roughly what?", "plans"],
  ["product", "never", "Anything the first version must not include or do?", "later, scope"],
  ["look", "feel", "Three words for how it should feel.", "DESIGN.md overview"],
  ["look", "like", "A product or site whose look you like (a link is best), or none.", "DESIGN.md direction"],
  ["look", "colour", "A brand colour, or should I pick one?", "DESIGN.md colors"],
  ["look", "mode", "Light, dark, or both?", "DESIGN.md colors"],
  ["look", "voice", "How should it talk? (plain, playful, formal...)", "copy, video, launch"],
  ["go-aheads", "spend", "May I create resources that can cost money (a database project, a paid build)?", "database, deploy"],
  ["go-aheads", "public", "May I put it live on the public internet when it passes its checks?", "deploy"],
  ["go-aheads", "live", "Real payments from the start, or test mode until you say?", "payments"],
];
function questionProblems(m, r) {
  const p = [];
  const open = QUESTIONS.filter(([, k]) => !String(m.answers?.[k] ?? "").trim()).map(([, k]) => k);
  if (open.length) p.push(`\`ship-today questions\`, ask the person once, then \`ship-today answer <key> "<value>"\` for: ${open.join(", ")}`);
  if (!fs.existsSync(path.join(r, "DESIGN.md"))) p.push("`ship-today design` to start DESIGN.md, fill it from the answers (references/questions.md)");
  else if (m.stages?.design !== fileHash(path.join(r, "DESIGN.md"))) p.push("`ship-today design` to check DESIGN.md (it changed, or has not passed yet)");
  return p;
}
const fileHash = (p) => createHash("sha1").update(fs.readFileSync(p)).digest("hex");
function stages(r) {
  const m = load(r);
  const env = readEnv(r);
  const paid = paidPlans(m);
  const s = m.stages ?? {};
  const missingPrices = paid.filter((p) => !p.stripePriceId).map((p) => p.key);
  const brief = briefProblems(m);
  const off = (svc) => Array.isArray(m.services) && !m.services.includes(svc);
  const next = isNext(m);
  const stack = stackProblems(m, r);
  return [
    ...(m.answers ? [{ id: "questions", done: questionProblems(m, r).length === 0, next: questionProblems(m, r).join("; then ") }] : []),
    { id: "stack", skip: !m.stack, done: stack.length === 0, next: `layer 0 (references/layer0.md): ${stack.join("; ")}` },
    { id: "brief", done: brief.length === 0, next: `fill ship.json: ${brief.join("; ")}` },
    {
      id: "database",
      skip: off("supabase"),
      done: Boolean(m.supabase?.projectRef && env[`${pub(m)}SUPABASE_URL`] && env[`${pub(m)}SUPABASE_PUBLISHABLE_KEY`] && s.database),
      next: !m.supabase?.projectRef
        ? "pick or create the Supabase project (ask before creating: it can cost money), then `ship-today supabase <ref> <url> <publishable key>`"
        : "apply supabase/migrations/*.sql in order with the Supabase MCP (check the ref first), run get_advisors, then `ship-today done database`",
    },
    {
      id: "payments",
      skip: paid.length === 0 || off("stripe"),
      done: missingPrices.length === 0 && Boolean(env.STRIPE_SECRET_KEY) && Boolean(env.SUPABASE_SECRET_KEY),
      next: missingPrices.length
        ? `create a Stripe product + price per paid plan with the Stripe MCP (test mode), then \`ship-today set plans.<key>.stripePriceId price_...\` for: ${missingPrices.join(", ")}`
        : "ask the person to paste STRIPE_SECRET_KEY and SUPABASE_SECRET_KEY into .env.local (see `ship-today env`)",
    },
    { id: "build", done: Boolean(s.build), next: (next ? "build the core loop in src/app/app, the landing page and pricing copy" : "build the core loop end to end, following STACK.md and the installed skills") + ", then `ship-today done build`" },
    { id: "check", done: Boolean(s.check) && s.check === head(r), next: `\`ship-today check\` (${next ? "typecheck, lint, build, smoke test" : (m.stack.checks ?? []).map((c) => c.name).join(", ") || "stack.checks"}); fix and repeat until it passes` },
    m.stack?.ship?.run || (!next && !(m.services ?? []).includes("vercel"))
      ? { id: "deploy", done: Boolean(m.url), next: `ask first, then ${m.stack.ship?.run ? "`ship-today deploy --confirm` (runs stack.ship.run)" : `ship it by hand (${m.stack.ship?.how ?? "stack.ship.how"})`}, then \`ship-today set url https://...\` (where people get it)` }
      : { id: "deploy", skip: off("vercel"), done: Boolean(m.url), next: (m.vercel?.project ? "" : "`ship-today vercel` to link the Vercel project (a person runs `npx vercel login` first); ") + "ask first, then `ship-today deploy --confirm` (pushes .env.local to Vercel and deploys), then `ship-today stripe-webhook`" + (paid.length ? "" : " (skip the webhook: no paid plans)") },
    { id: "video", done: Boolean(m.launch?.video), next: "run the brag skill in this repo, then `ship-today set launch.video <path>` and `ship-today frames`" },
    { id: "launch", skip: off("producthunt"), done: Boolean(m.launch?.productHuntId), next: "`ship-today launch-kit`, then the Product Hunt MCP flow in references/launch.md; `ship-today set launch.productHuntId <id>`" },
    ...validateStage(m),
  ];
}
const SKIP_DIRS = new Set(["node_modules", "target", "dist", "build", ".git", ".next", ".expo"]);
// The last stage: read the signal against the bet and record a verdict.
function validateStage(m) {
  if (!m.bet) return [];
  return [{ id: "validate", after: "launch", done: Boolean(m.bet.verdict), next: !(m.bet.readings ?? []).length
    ? `once it is in front of strangers: \`ship-today signal visitors=<n> ${m.bet.signal || "<signal>"}=<n>\` with totals from the real sources (references/validate.md)`
    : "`ship-today signal` for where the bet stands; when the window closes or the target is reached, the person decides: `ship-today verdict go|change|stop \"why\"`" }];
}
const DAY = 86400000;
// Where the bet stands, from its readings. Readings are running totals, newest last.
function betState(b) {
  const last = (b.readings ?? []).at(-1);
  const have = Number(last?.[b.signal] ?? 0);
  const day = b.started ? Math.floor((Date.now() - Date.parse(b.started)) / DAY) + 1 : 0;
  const left = b.days - day + 1;
  const state = have >= b.target ? "reached" : b.started && left <= 0 ? "closed" : "open";
  return { last, have, day, left, state };
}
// Fingerprint of the code a check covered: a later edit to src/ makes the check stale.
function head(r) {
  const hash = createHash("sha1");
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) SKIP_DIRS.has(e.name) || walk(p);
      else hash.update(e.name).update(fs.readFileSync(p));
    }
  };
  for (const rel of load(r).stack?.src ?? ["src", "package.json"]) {
    const p = path.join(r, rel);
    if (!fs.existsSync(p)) continue;
    if (fs.statSync(p).isDirectory()) walk(p);
    else hash.update(rel).update(fs.readFileSync(p));
  }
  return hash.digest("hex");
}

// ---------- commands ----------
const commands = {
  doctor() {
    const who = vercelUser();
    const rows = [
      ["node >= 20", Number(process.versions.node.split(".")[0]) >= 20, process.versions.node],
      ["npm", has("npm"), ""],
      ["git", has("git"), ""],
      ["vercel signed in (a person runs `npx vercel login`)", Boolean(who), who],
      ["gh (optional: GitHub repo)", has("gh"), ""],
      ["ffmpeg (optional: gallery frames)", has("ffmpeg"), ""],
      ["stripe CLI (optional: local webhooks)", has("stripe"), ""],
    ];
    for (const [name, ok, note] of rows) out(`${ok ? "ok  " : "MISS"} ${name} ${note}`);
    out("\nMCP servers this skill drives (check with ToolSearch, they are not visible to this script):");
    out("  supabase      https://mcp.supabase.com/mcp   (unpinned, or pinned to THIS product's ref)");
    out("  stripe        https://mcp.stripe.com         (OAuth; start in test mode / a sandbox)");
    out("  producthunt   https://mcp.producthunt.com/mcp");
    out("  vercel        https://mcp.vercel.com         (optional: deploy logs and project settings)");
  },

  new() {
    const slug = slugify(args[0] ?? "");
    if (!slug) fail('usage: ship-today new <slug> --name "Name" [--tagline "..."] [--parent <dir>] [--stack rust,tauri --kind desktop]');
    const parent = path.resolve(String(flags.parent ?? process.cwd()));
    const dir = path.join(parent, slug);
    if (fs.existsSync(dir) && fs.readdirSync(dir).length) fail(`${dir} already exists and is not empty`);

    const given = (f) => (flags[f] && flags[f] !== true ? String(flags[f]) : "");
    const list = (v) => v.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
    const tech = list(given("stack"));
    const picked = given("services") ? list(given("services")) : userCfg().services ?? DEFAULT_SERVICES;
    const unknown = picked.filter((x) => !SERVICES[x]);
    if (unknown.length) fail(`unknown service: ${unknown.join(", ")}. Choose from: ${Object.keys(SERVICES).join(", ")}`);
    const base = {
      name: given("name") || slug,
      slug,
      tagline: given("tagline"),
      description: "",
      audience: "",
      coreLoop: "",
      features: [],
      // What this launch is testing. Written before the build, never moved after the numbers come in.
      bet: { claim: "", signal: "", target: 0, days: 14, readings: [], verdict: "" },
    };
    base.answers = {};
    if (given("idea") || process.env.SHIP_TODAY_IDEA) base.idea = given("idea") || process.env.SHIP_TODAY_IDEA;
    const tail = { agent: pickAgent(), url: "", launch: { video: "", videoUrl: "", productHuntId: "" }, stages: {} };

    // Any other stack: an empty repo with the recipe still to be researched (layer 0).
    if (tech.length && !["next", "nextjs", "next.js"].includes(tech.join(","))) {
      fs.mkdirSync(dir, { recursive: true });
      // Database, payments and web hosting are opt-in here: `ship-today set services [...]`.
      const services = given("services") ? picked : picked.filter((x) => !["supabase", "stripe", "vercel"].includes(x));
      save(dir, {
        ...base,
        plans: [{ key: "free", name: "Free", price: 0, currency: "usd", interval: "month", features: [] }],
        stack: { kind: given("kind") || "app", tech, scaffold: "", src: ["src"], checks: [], ship: { how: "", run: "" } },
        services,
        ...tail,
      });
      fs.writeFileSync(path.join(dir, ".gitignore"), ".env*\n\n# ship-today\n/launch/frames/\n/.ship-scaffold/\n");
      writeMcp(dir, load(dir));
      writeWrapper(dir, "codex");
      writeWrapper(dir, pickAgent());
      sh("git init -q", { cwd: dir });
      sh("git add -A", { cwd: dir, quiet: true });
      sh('git commit -q -m "Start from Ship Today"', { cwd: dir, quiet: true });
      out(`created ${dir} (${tech.join(", ")})`);
      out("next: layer 0. `ship-today skills`, research the stack, then `ship-today status`");
      return;
    }

    out(`scaffolding ${dir}`);
    const cna = `npx --yes create-next-app@latest "${slug}" --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes`;
    if (!sh(cna, { cwd: parent }).ok) fail("create-next-app failed");
    if (!sh("npm install @supabase/supabase-js @supabase/ssr stripe", { cwd: dir }).ok) fail("npm install failed");

    // Overlay the template tree.
    const copy = (from, to) => {
      for (const e of fs.readdirSync(from, { withFileTypes: true })) {
        const src = path.join(from, e.name);
        const dst = path.join(to, e.name);
        if (e.isDirectory()) {
          fs.mkdirSync(dst, { recursive: true });
          copy(src, dst);
        } else if (!e.name.endsWith(".tpl")) fs.copyFileSync(src, dst);
      }
    };
    copy(TEMPLATES, dir);

    // Next 16 renamed middleware to proxy; write whichever this install wants.
    const nextMajor = Number(readJson(path.join(dir, "node_modules/next/package.json")).version.split(".")[0]);
    const fn = nextMajor >= 16 ? "proxy" : "middleware";
    fs.writeFileSync(
      path.join(dir, "src", `${fn}.ts`),
      fs.readFileSync(path.join(TEMPLATES, "proxy.ts.tpl"), "utf8").replaceAll("__FN__", fn),
    );

    // Baseline security headers, written into the generator's own config file.
    const nextConfig = path.join(dir, "next.config.ts");
    const slot = "  /* config options here */\n";
    if (fs.existsSync(nextConfig)) {
      const before = fs.readFileSync(nextConfig, "utf8").replace(/\r\n/g, "\n");
      if (before.includes(slot)) fs.writeFileSync(nextConfig, before.replace(slot, NEXT_HEADERS));
    }

    // The page title and description come from ship.json, not "Create Next App".
    const layout = path.join(dir, "src", "app", "layout.tsx");
    if (fs.existsSync(layout)) {
      const before = fs.readFileSync(layout, "utf8");
      const after = before
        .replace(
          /export const metadata: Metadata = \{[\s\S]*?\};/,
          "export const metadata: Metadata = {\n  title: { default: `${product.name}: ${product.tagline}`, template: `%s | ${product.name}` },\n  description: product.description || product.tagline,\n};",
        )
        .replace('import "./globals.css";', 'import { product } from "@/lib/config";\nimport "./globals.css";');
      if (after.includes("product.name")) fs.writeFileSync(layout, after);
    }

    const pkg = readJson(path.join(dir, "package.json"));
    pkg.scripts.typecheck ??= "tsc --noEmit";
    writeJson(path.join(dir, "package.json"), pkg);

    save(dir, {
      ...base,
      plans: [
        { key: "free", name: "Free", price: 0, currency: "usd", interval: "month", features: [] },
        { key: "pro", name: "Pro", price: 900, currency: "usd", interval: "month", features: [], stripePriceId: "" },
      ],
      stack: {
        preset: "next",
        kind: "web",
        tech: ["nextjs", ...picked.filter((x) => ["supabase", "stripe"].includes(x))],
        src: ["src", "package.json"],
        checks: [
          { name: "typecheck", run: "npm run typecheck --silent" },
          { name: "lint", run: "npm run lint --silent" },
          { name: "build", run: "npm run build --silent" },
        ],
        ship: { how: "Vercel production deploy" },
      },
      services: picked,
      supabase: { projectRef: "" },
      ...tail,
    });

    fs.writeFileSync(
      envFile(dir),
      [
        "# Filled by `ship-today supabase` (from the Supabase MCP):",
        "NEXT_PUBLIC_SUPABASE_URL=",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=",
        "",
        "# Paste these two yourself. Never put them in chat.",
        "# Supabase: dashboard > Project Settings > API keys > secret key",
        "SUPABASE_SECRET_KEY=",
        "# Stripe: https://dashboard.stripe.com/test/apikeys (sk_test_... until you go live)",
        "STRIPE_SECRET_KEY=",
        "",
        "# Filled by `ship-today stripe-webhook`:",
        "STRIPE_WEBHOOK_SECRET=",
        "",
      ].join("\n"),
    );
    writeMcp(dir, load(dir));
    const gi = path.join(dir, ".gitignore");
    const ignore = fs.existsSync(gi) ? fs.readFileSync(gi, "utf8") : "";
    if (!/^\.env\*?/m.test(ignore)) fs.appendFileSync(gi, "\n.env*\n");
    fs.appendFileSync(gi, "\n# ship-today\n/launch/frames/\n");

    writeWrapper(dir, "codex"); // AGENTS.md: read by Codex, OpenCode and most other tools
    writeWrapper(dir, pickAgent());

    if (!fs.existsSync(path.join(dir, ".git"))) sh("git init -q", { cwd: dir });
    sh("git add -A", { cwd: dir, quiet: true });
    sh('git commit -q -m "Scaffold from Ship Today"', { cwd: dir, quiet: true });

    out(`\ncreated ${dir} (Next ${nextMajor}, ${fn}.ts)`);
    if (load(dir).services.includes("vercel")) vercelLink(dir);
    out("next: `ship-today skills` for the stack's skills, then the brief; `ship-today status` says what is left");
  },

  // ship-today scaffold "<command>"   run the stack's own generator and lay its output into this repo
  scaffold() {
    const r = root();
    const cmd = args.join(" ").trim();
    if (!cmd) fail('usage: ship-today scaffold "<the stack\'s create command, with its non-interactive flags>"');
    const m = load(r);
    const tmp = path.join(r, ".ship-scaffold");
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp);
    // stdin is closed: a generator that stops to ask a question fails here instead of hanging.
    const res = sh(cmd, { cwd: tmp, stdio: ["ignore", "pipe", "pipe"] });
    if (!res.ok) {
      fs.rmSync(tmp, { recursive: true, force: true });
      fail(`scaffold failed\n${(res.stdout + res.stderr).trim().split(/\r?\n/).slice(-30).join("\n")}`);
    }
    // Generators either fill the folder they run in or make one folder inside it.
    const made = fs.readdirSync(tmp);
    const from = made.length === 1 && fs.statSync(path.join(tmp, made[0])).isDirectory() ? path.join(tmp, made[0]) : tmp;
    const kept = [];
    for (const name of fs.readdirSync(from)) {
      const src = path.join(from, name);
      const dst = path.join(r, name);
      if (name === ".git") continue; // this repo already has its history
      if (name === ".gitignore" && fs.existsSync(dst)) fs.appendFileSync(dst, "\n" + fs.readFileSync(src, "utf8"));
      else if (fs.existsSync(dst)) kept.push(name);
      else fs.renameSync(src, dst);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    (m.stack ??= {}).scaffold = cmd;
    save(r, m);
    out(`scaffolded into ${r}${kept.length ? `\nkept this repo's own: ${kept.join(", ")}` : ""}`);
  },

  // ship-today vercel   link this repo to its Vercel project (`new` does it when signed in)
  vercel() {
    const r = root();
    writeMcp(r, load(r));
    if (!vercelLink(r)) process.exit(1);
  },

  status() {
    if (!flags.dir && !findRoot()) {
      out("no product in this folder yet. The whole run, in order:");
      SEQUENCE.forEach(([n, what], i) => out(`  ${String(i).padStart(2)}  ${n.padEnd(10)} ${what}`));
      return out('\nstart one: ship-today "your idea"');
    }
    const r = root();
    const m = load(r);
    out(`${m.name} (${r})`);
    let shown = false;
    for (const s of stages(r)) {
      const mark = s.skip ? "skip" : s.done ? "done" : "TODO";
      out(`  ${mark}  ${s.id}`);
      if (!s.skip && !s.done && !shown) {
        out(`        next: ${s.next}`);
        shown = true;
      }
    }
    if (!shown) out("  everything is done.");
  },

  // ship-today set a.b.c value   (plans.<key>.field addresses a plan by its key)
  set() {
    const r = root();
    const [keyPath, ...rest] = args;
    if (!keyPath || !rest.length) fail("usage: ship-today set <path> <value>");
    const m = load(r);
    const raw = rest.join(" ");
    let value = raw;
    try {
      value = JSON.parse(raw);
    } catch {}
    const parts = keyPath.split(".");
    let node = m;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (Array.isArray(node)) {
        const hit = node.find((x) => x.key === k);
        if (!hit) fail(`no entry with key "${k}"`);
        node = hit;
      } else node = node[k] ??= {};
    }
    node[parts.at(-1)] = value;
    save(r, m);
    if (parts[0] === "services") writeMcp(r, m);
    out(`${keyPath} = ${JSON.stringify(value)}`);
  },

  // ship-today signal [key=number ...] [--started YYYY-MM-DD]   record totals so far; with nothing, show where the bet stands
  signal() {
    const r = root();
    const m = load(r);
    const b = m.bet;
    if (!b?.signal || !(b.target > 0)) fail("no bet yet: fill bet.claim, bet.signal and bet.target in ship.json (the brief)");
    if (flags.started && flags.started !== true) b.started = new Date(String(flags.started)).toISOString();
    if (args.length) {
      const reading = { at: new Date().toISOString() };
      for (const a of args) {
        const [k, v] = a.split("=");
        if (!/^[a-z][a-z0-9_]*$/i.test(k ?? "") || v === undefined || !Number.isFinite(Number(v))) fail(`not name=number: ${a}`);
        reading[k] = Number(v);
      }
      if (!(b.signal in reading)) fail(`a reading must include the bet's own signal: ${b.signal}=<total so far>`);
      b.started ??= reading.at; // the window opens with the first reading unless --started says otherwise
      (b.readings ??= []).push(reading);
    }
    save(r, m);
    out(`bet: ${b.claim}`);
    out(`     ${b.target} ${b.signal} within ${b.days} days`);
    if (!(b.readings ?? []).length) return out("no readings yet: ship-today signal visitors=<n> " + b.signal + "=<n>");
    const keys = [...new Set(b.readings.flatMap((x) => Object.keys(x)))].filter((k) => k !== "at");
    out("\n  " + ["date".padEnd(10), ...keys.map((k) => k.padStart(Math.max(8, k.length)))].join("  "));
    for (const x of b.readings) out("  " + [x.at.slice(0, 10), ...keys.map((k) => String(x[k] ?? "-").padStart(Math.max(8, k.length)))].join("  "));
    const s = betState(b);
    out(`\n${b.signal}: ${s.have} of ${b.target} (${Math.round((s.have / b.target) * 100)}%), day ${s.day} of ${b.days}`);
    if (s.last.visitors) out(`${b.signal} per 100 visitors: ${((s.have / s.last.visitors) * 100).toFixed(1)}  (${s.last.visitors} visitors)`);
    if (s.state === "reached") out("target reached: the bet held. The person decides: `ship-today verdict go \"why\"`");
    else if (s.state === "closed") out("the window has closed short of the target. The person decides: `ship-today verdict change|stop \"why\"` (or go, with the reason)");
    else out(`${s.left} day${s.left === 1 ? "" : "s"} left. Too few visitors to judge is a reach problem, not an answer: put it in front of more people first.`);
  },

  // ship-today verdict <go|change|stop> "why"   the person's decision on the bet
  verdict() {
    const r = root();
    const m = load(r);
    const [v, ...why] = args;
    if (!["go", "change", "stop"].includes(v) || !why.length) fail('usage: ship-today verdict <go|change|stop> "one line: why, with the numbers"');
    if (!(m.bet?.readings ?? []).length) fail("no readings: a verdict needs numbers. `ship-today signal ...` first");
    Object.assign(m.bet, { verdict: v, why: why.join(" "), decided: new Date().toISOString() });
    if (v === "change") {
      // Keep the product, test a different bet: the old one is filed and the brief opens again.
      (m.bets ??= []).push(m.bet);
      m.bet = { claim: "", signal: m.bet.signal, target: m.bet.target, days: m.bet.days, readings: [], verdict: "" };
    }
    save(r, m);
    out(v === "change" ? `filed as bet ${m.bets.length}. Next: a new bet.claim that changes one thing (who, the promise, or the price), then \`ship-today status\`` : `verdict: ${v}. ${why.join(" ")}`);
  },

  // ship-today questions   the one round of questions, and which are still open
  questions() {
    const r = root();
    const m = load(r);
    let group = "";
    for (const [g, k, q, feeds] of QUESTIONS) {
      if (g !== group) out(`\n${(group = g)}`);
      const a = String(m.answers?.[k] ?? "").trim();
      out(`  ${a ? "have" : "ASK "} ${k.padEnd(7)} ${q}`);
      out(`               ${a ? `= ${a}` : dim(`feeds ${feeds}`)}`);
    }
    out('\nrecord each: ship-today answer <key> "<value>"   (what the prompt already says counts: record it without asking)');
  },

  // ship-today answer <key> <value...>   record one answer
  answer() {
    const r = root();
    const [k, ...v] = args;
    if (!QUESTIONS.some(([, key]) => key === k) || !v.length) fail(`usage: ship-today answer <${QUESTIONS.map(([, key]) => key).join("|")}> "<value>"`);
    const m = load(r);
    (m.answers ??= {})[k] = v.join(" ");
    save(r, m);
    const left = QUESTIONS.filter(([, key]) => !String(m.answers[key] ?? "").trim()).length;
    out(`${k} = ${m.answers[k]}${left ? `  (${left} still open)` : "  (all answered)"}`);
  },

  // ship-today design [--export css-vars|css-tailwind|json-tailwind|dtcg]   start DESIGN.md, or check it and export its tokens
  design() {
    const r = root();
    const m = load(r);
    const file = path.join(r, "DESIGN.md");
    if (!fs.existsSync(file)) {
      const a = m.answers ?? {};
      fs.writeFileSync(file, `---
version: alpha
name: ${m.name}
description: TODO one line, from "${a.feel || "the feel the person asked for"}"
colors:
  primary: "TODO"      # main text and the darkest surface
  neutral: "TODO"      # the page background
  accent: "TODO"       # the one colour for actions (${a.colour || "ask, or pick"})
  muted: "TODO"        # secondary text
  line: "TODO"         # borders and dividers
typography:
  h1:
    fontFamily: TODO
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1.1
  h2:
    fontFamily: TODO
    fontSize: 2rem
    fontWeight: 700
  body-md:
    fontFamily: TODO
    fontSize: 1rem
    lineHeight: 1.5
  label:
    fontFamily: TODO
    fontSize: 0.875rem
rounded:
  sm: 4px
  md: 8px
  lg: 16px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.md}"
    padding: 12px
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.lg}"
    padding: 24px
---

## Overview

TODO Two or three sentences: who it is for, how it should feel (${a.feel || "three words"}), what it borrows from (${a.like || "nothing named"}), how it talks (${a.voice || "voice"}).

## Colors

TODO One line per colour: what it is for, and where it must not be used. Mode: ${a.mode || "light, dark or both"}.

## Typography

TODO Which face for headlines, which for text, and the one rule that keeps it consistent.

## Layout

TODO Page width, the grid, how much air.

## Components

TODO The button, the card, the input: one line each.

## Do's and Don'ts

TODO Three of each, specific to this product.
`);
      return out("DESIGN.md started. Replace every TODO from the answers (references/questions.md), then `ship-today design` again to check it.");
    }
    if (/\bTODO\b/.test(fs.readFileSync(file, "utf8"))) fail(`DESIGN.md still has ${fs.readFileSync(file, "utf8").match(/\bTODO\b/g).length} TODO. Fill them, then run this again.`);
    const res = sh('npx --yes @google/design.md lint DESIGN.md --format json', { cwd: r, stdio: ["ignore", "pipe", "pipe"], timeout: 180000 });
    let report;
    try {
      report = JSON.parse(res.stdout.slice(res.stdout.indexOf("{")));
    } catch {
      fail(`could not run the DESIGN.md linter (npx @google/design.md)\n${(res.stdout + res.stderr).trim().split(/\r?\n/).slice(-6).join("\n")}`);
    }
    const bad = report.findings.filter((x) => x.severity === "error" || x.rule === "contrast-ratio");
    for (const x of report.findings.filter((y) => y.severity !== "info")) out(`${bad.includes(x) ? "FAIL" : "note"} ${x.path ?? ""}  ${x.message}`);
    if (bad.length) fail("DESIGN.md does not pass: fix the FAIL lines (contrast counts: text must be readable), then run this again.");
    const fmt = flags.export && flags.export !== true ? String(flags.export) : isNext(m) ? "css-tailwind" : "css-vars";
    if (!/^[\w-]+$/.test(fmt)) fail(`not an export format: ${fmt}`);
    const exp = sh(`npx --yes @google/design.md export DESIGN.md --format ${fmt}`, { cwd: r, stdio: ["ignore", "pipe", "pipe"], timeout: 180000 });
    if (exp.ok && exp.stdout.trim()) {
      fs.mkdirSync(path.join(r, "design"), { recursive: true });
      const name = fmt.startsWith("css") ? "tokens.css" : "tokens.json";
      fs.writeFileSync(path.join(r, "design", name), exp.stdout);
      out(`tokens: design/${name} (${fmt})`);
    }
    (m.stages ??= {}).design = fileHash(file);
    save(r, m);
    out("DESIGN.md passes. Every screen, page, image and video follows it from here.");
  },

  done() {
    const r = root();
    const id = args[0];
    if (!["database", "build"].includes(id)) fail("usage: ship-today done <database|build>  (the other stages are detected)");
    const m = load(r);
    (m.stages ??= {})[id] = new Date().toISOString();
    save(r, m);
    out(`${id} marked done`);
  },

  // ship-today supabase <ref> [url] [publishableKey]   pins this repo to one project
  supabase() {
    const r = root();
    const [ref, url, key] = args;
    if (!/^[a-z0-9]{16,}$/.test(ref ?? "")) fail("usage: ship-today supabase <project ref> [url] [publishable key]");
    const m = load(r);
    m.supabase = { ...(m.supabase ?? {}), projectRef: ref };
    save(r, m);
    const mcpFile = writeMcp(r, m);
    const pairs = { [`${pub(m)}SUPABASE_URL`]: url ?? `https://${ref}.supabase.co` };
    if (key) pairs[`${pub(m)}SUPABASE_PUBLISHABLE_KEY`] = key;
    setEnv(r, pairs);
    out(`pinned to ${ref}; ${mcpFile ?? "no MCP file for this tool"} and .env.local updated${key ? "" : " (publishable key still missing)"}`);
  },

  // ship-today env                 what is set and where each value comes from (never prints values)
  // ship-today env KEY=VALUE ...   set non-secret values
  env() {
    const r = root();
    const m = load(r);
    if (args.length) {
      const pairs = {};
      for (const a of args) {
        const i = a.indexOf("=");
        if (i < 1) fail(`not KEY=VALUE: ${a}`);
        const k = a.slice(0, i);
        if (envKeys(m).find((e) => e.key === k)?.human) fail(`${k} is a secret: a person pastes it into .env.local, it never goes through chat`);
        pairs[k] = a.slice(i + 1);
      }
      setEnv(r, pairs);
      out(`set ${Object.keys(pairs).join(", ")}`);
      return;
    }
    const env = readEnv(r);
    const paid = paidPlans(m).length > 0;
    for (const e of envKeys(m)) {
      if (e.paid && !paid) continue;
      if (/SUPABASE/.test(e.key) && Array.isArray(m.services) && !m.services.includes("supabase")) continue;
      const from = typeof e.from === "function" ? e.from(m) : e.from;
      out(`${env[e.key] ? "set " : "MISS"} ${e.key}${env[e.key] ? "" : `\n       ${from}`}`);
    }
  },

  // ship-today stripe-webhook [url]   create the endpoint with the Stripe API and store its signing secret
  async "stripe-webhook"() {
    const r = root();
    const m = load(r);
    const env = readEnv(r);
    const base = (args[0] ?? m.url ?? "").replace(/\/$/, "");
    if (!/^https:\/\//.test(base)) fail("needs a deployed https url: `ship-today stripe-webhook https://...` (or deploy first)");
    if (!env.STRIPE_SECRET_KEY) fail("STRIPE_SECRET_KEY is not in .env.local");
    const body = new URLSearchParams({ url: `${base}/api/stripe/webhook`, description: `${m.name} (Ship Today)` });
    for (const e of ["checkout.session.completed", "customer.subscription.updated", "customer.subscription.deleted"]) body.append("enabled_events[]", e);
    const res = await fetch("https://api.stripe.com/v1/webhook_endpoints", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const json = await res.json();
    if (!res.ok) fail(`Stripe refused: ${json.error?.message ?? res.status}`);
    setEnv(r, { STRIPE_WEBHOOK_SECRET: json.secret });
    out(`webhook ${json.id} -> ${json.url} (${json.livemode ? "LIVE" : "test"} mode)`);
    out("signing secret written to .env.local; run `ship-today deploy --confirm` again so the host has it");
  },

  // ship-today check   typecheck, lint, build, then start the build and hit the routes
  async check() {
    const r = root();
    const m = load(r);
    const env = readEnv(r);
    const steps = m.stack?.checks?.length
      ? m.stack.checks.map((c) => [c.name, c.run])
      : [
          ["typecheck", "npm run typecheck --silent"],
          ["lint", "npm run lint --silent"],
          ["build", "npm run build --silent"],
        ];
    if (!isNext(m) && !m.stack.checks?.length) fail("stack.checks is empty: layer 0 records the commands that prove this stack builds");
    for (const [name, cmd] of steps) {
      const res = sh(cmd, { cwd: r, quiet: true });
      if (!res.ok) {
        out(`FAIL ${name}`);
        out((res.stdout + res.stderr).trim().split(/\r?\n/).slice(-40).join("\n"));
        process.exit(1);
      }
      out(`ok   ${name}`);
    }

    // Stripe sanity: every price id exists in the mode the secret key belongs to.
    if (env.STRIPE_SECRET_KEY) {
      for (const p of paidPlans(m).filter((x) => x.stripePriceId)) {
        const res = await fetch(`https://api.stripe.com/v1/prices/${p.stripePriceId}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } });
        const j = await res.json();
        const good = res.ok && j.unit_amount === p.price && j.currency === p.currency;
        out(`${good ? "ok  " : "FAIL"} stripe price ${p.key}${good ? "" : `: ${j.error?.message ?? `Stripe has ${j.unit_amount} ${j.currency}, ship.json has ${p.price} ${p.currency}`}`}`);
        if (!good) process.exit(1);
      }
    }

    if (!isNext(m)) {
      (m.stages ??= {}).check = head(r);
      save(r, m);
      return out("passed");
    }

    const port = 4300 + Math.floor(Math.random() * 500);
    const server = spawn(process.execPath, [path.join(r, "node_modules/next/dist/bin/next"), "start", "-p", String(port)], { cwd: r, stdio: "ignore" });
    const base = `http://127.0.0.1:${port}`;
    let up = false;
    for (let i = 0; i < 60 && !up; i++) {
      await new Promise((res) => setTimeout(res, 500));
      up = await fetch(base, { redirect: "manual" }).then(() => true, () => false);
    }
    let bad = !up;
    if (!up) out("FAIL smoke: the server never answered");
    else {
      const expect = [
        ["/", [200]],
        ["/pricing", [200]],
        ["/login", [200]],
        ["/app", [307, 302]], // signed out: bounced to /login
        ...((m.smoke ?? []).map((p) => [p, [200]])),
      ];
      for (const [p, want] of expect) {
        const res = await fetch(base + p, { redirect: "manual" }).catch(() => null);
        const good = res && want.includes(res.status);
        out(`${good ? "ok  " : "FAIL"} GET ${p} -> ${res?.status ?? "no answer"}`);
        if (!good) bad = true;
      }
    }
    server.kill();
    if (bad) process.exit(1);
    (m.stages ??= {}).check = head(r);
    save(r, m);
    out("passed");
  },

  // ship-today deploy --confirm   push .env.local to Vercel production and deploy
  deploy() {
    const r = root();
    if (!flags.confirm) fail("deploying is public. Ask the person, then run `ship-today deploy --confirm`.");
    const m = load(r);
    if (m.stack?.ship?.run) {
      const res = sh(m.stack.ship.run, { cwd: r, stdio: ["ignore", "pipe", "pipe"] });
      const tailOf = (n) => (res.stdout + res.stderr).trim().split(/\r?\n/).slice(-n).join("\n");
      if (!res.ok) fail(`ship failed: ${m.stack.ship.run}\n${tailOf(30)}`);
      out(tailOf(8));
      out(m.url ? `shipped; ship.json url = ${m.url}` : "shipped. Now `ship-today set url https://...`: the page where people get it");
      return;
    }
    if (!isNext(m) && !(m.services ?? []).includes("vercel")) fail(`no stack.ship.run in ship.json. Ship it the way layer 0 found (${m.stack.ship?.how || "stack.ship.how is empty"}), then \`ship-today set url https://...\``);
    if (!m.vercel?.project && !vercelLink(r)) process.exit(1);
    // Only adds keys the host does not have. Vercel wants a person to approve replacing
    // a value, so a changed key is theirs to update: `vercel env add <KEY> production --force`.
    const onHost = vercel("env ls production", { cwd: r, quiet: true });
    for (const [k, v] of Object.entries(readEnv(r))) {
      if (!v || k.startsWith("VERCEL_")) continue; // VERCEL_* is the CLI's own, written by `vercel link`
      if (new RegExp(`\\b${k}\\b`).test(onHost.stdout + onHost.stderr)) {
        out(`kept env ${k} (already on Vercel)`);
        continue;
      }
      const res = spawnSync(`npx --yes vercel env add ${k} production`, { cwd: r, shell: true, input: v, encoding: "utf8" });
      out(`${res.status === 0 ? "ok  " : "FAIL"} env ${k}`);
    }
    const res = sh("npx --yes vercel deploy --prod --yes", { cwd: r, quiet: true });
    if (!res.ok) fail(`deploy failed\n${(res.stdout + res.stderr).trim().split(/\r?\n/).slice(-30).join("\n")}`);
    // Prefer the project's stable address over the per-deploy one.
    const found = res.stdout.match(/https:\/\/[a-z0-9.-]+\.vercel\.app/g) ?? [];
    const url = found.find((u) => u === `https://${m.slug}.vercel.app`) ?? found.pop();
    if (!m.url && url) {
      m.url = url;
      save(r, m);
    }
    out(`deployed: ${url}`);
    if ((m.plans ?? []).some((p) => p.price > 0)) out(`note: Vercel's terms allow its free Hobby plan for "personal or non-commercial use" only. Before this product takes real money, move the project to a paid Vercel plan or another host.`);
    out(`ship.json url = ${m.url}  (set your real domain with \`ship-today set url https://...\`)`);
    out("then: add <url>/auth/callback to Supabase > Authentication > URL Configuration (a person does this)");
  },

  // ship-today frames [video] [--count 4]   stills for the Product Hunt gallery
  frames() {
    const r = root();
    const m = load(r);
    const video = path.resolve(r, args[0] ?? m.launch?.video ?? "");
    if (!fs.existsSync(video) || fs.statSync(video).isDirectory()) fail("usage: ship-today frames <video>  (or `ship-today set launch.video <path>` first)");
    if (!has("ffmpeg")) fail("ffmpeg is not installed; take screenshots of the deployed site instead");
    const n = Number(flags.count ?? 4);
    const dur = Number(sh(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${video}"`, { quiet: true }).stdout.trim());
    if (!dur) fail("could not read the video's length");
    const dir = path.join(r, "launch", "frames");
    fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * dur) / n;
      const file = path.join(dir, `frame-${i + 1}.png`);
      sh(`ffmpeg -y -v error -ss ${t.toFixed(2)} -i "${video}" -frames:v 1 "${file}"`, { quiet: true });
      out(file);
    }
  },

  // ship-today launch-kit   the Product Hunt fields that come straight from ship.json
  "launch-kit"() {
    const r = root();
    const m = load(r);
    if (!m.url) fail("deploy first: Product Hunt needs the live link");
    const paid = paidPlans(m).length;
    const free = (m.plans ?? []).length - paid;
    const kit = {
      url: m.url,
      values: {
        name: m.name,
        tagline: m.tagline,
        description: m.description,
        pricingType: !paid ? "free" : free ? "free_options" : "payment_required",
        videoUrl: m.launch?.videoUrl || null,
        commentBody: "",
      },
      todo: [
        "write commentBody: the maker's first comment, in the person's own voice, as HTML (<p>, <ul><li>); they approve the wording",
        "get_launch_context(url, name, description) for limits, topic and category ids, and product_candidates",
        m.launch?.videoUrl ? null : "videoUrl must be a public YouTube or Loom link: the person uploads the brag video, then `ship-today set launch.videoUrl <link>`",
      ].filter(Boolean),
    };
    const warn = [];
    if (m.name.length > 40) warn.push(`name is ${m.name.length} chars; get_launch_context takes 40`);
    if (m.tagline.length > 60) warn.push(`tagline is ${m.tagline.length} chars; aim for 60`);
    if (m.description.length > 500) warn.push(`description is ${m.description.length} chars; get_launch_context takes 500`);
    const dir = path.join(r, "launch");
    fs.mkdirSync(dir, { recursive: true });
    writeJson(path.join(dir, "producthunt.json"), kit);
    out(path.join(dir, "producthunt.json"));
    for (const w of warn) out(`warn: ${w}`);
    const frames = path.join(dir, "frames");
    out(fs.existsSync(frames) ? `gallery: ${fs.readdirSync(frames).length} frames in ${frames}` : "gallery: none yet (`ship-today frames`)");
  },
};

// ---------- the CLI around the skill ----------
const CLAUDE_HOME = path.join(os.homedir(), ".claude");
const INSTALLED = path.join(CLAUDE_HOME, "skills", "ship-today");

// ship-today install [--force]   put the skill where Claude Code finds it
commands.install = () => {
  if (fs.existsSync(INSTALLED) && !flags.force) return out(`skill already installed: ${INSTALLED}`);
  if (fs.existsSync(INSTALLED) && fs.realpathSync(INSTALLED) === SKILL) return out(`skill is running from ${INSTALLED}`);
  fs.rmSync(INSTALLED, { recursive: true, force: true });
  fs.cpSync(SKILL, INSTALLED, { recursive: true });
  out(`skill installed: ${INSTALLED}`);
};

// ship-today addons   optional extras this machine has, and how to get the rest
commands.addons = () => {
  const here = flags.dir || fs.existsSync(path.join(process.cwd(), "ship.json"));
  const env = here ? readEnv(root()) : {};
  const plugin = (name) => fs.existsSync(path.join(CLAUDE_HOME, "plugins", "cache", name)) || fs.existsSync(path.join(CLAUDE_HOME, "skills", name));
  const rows = [
    ["brag", plugin("brag"), "launch video (stage 7)", "install the brag plugin in Claude Code"],
    ["elevenlabs", Boolean(process.env.ELEVENLABS_API_KEY || env.ELEVENLABS_API_KEY || userCfg().keys?.ELEVENLABS_API_KEY), "narration for the video: `ship-today voice`", "put ELEVENLABS_API_KEY in the environment or .env.local (or connect the ElevenLabs MCP)"],
    ["caveman", plugin("caveman"), "shorter replies during a run, fewer output tokens", "claude plugin marketplace add JuliusBrussee/caveman && claude plugin install caveman@caveman"],
    ["ffmpeg", has("ffmpeg"), "gallery stills: `ship-today frames`", "install ffmpeg"],
    ["stripe cli", has("stripe"), "local webhook testing", "install the Stripe CLI"],
  ];
  for (const [name, ok, what, how] of rows) out(`${ok ? "on  " : "off "} ${name.padEnd(11)} ${what}${ok ? "" : `\n                 to add: ${how}`}`);
};

// ship-today voice "text" [--out file.mp3] [--voice id] [--model id]   ElevenLabs narration
commands.voice = async () => {
  const text = args.join(" ").trim();
  if (!text) fail('usage: ship-today voice "what to say" [--out launch/voice.mp3] [--voice <id>]');
  let env = {};
  let base = process.cwd();
  if (flags.dir || fs.existsSync(path.join(base, "ship.json"))) {
    base = root();
    env = readEnv(base);
  }
  const key = process.env.ELEVENLABS_API_KEY || env.ELEVENLABS_API_KEY || userCfg().keys?.ELEVENLABS_API_KEY;
  if (!key) fail("ELEVENLABS_API_KEY is not set (environment or .env.local). Narration is optional: skip it, or use the ElevenLabs MCP.");
  const voice = flags.voice && flags.voice !== true ? flags.voice : "cgSgspJ2msm6clMCkdW9"; // Jessica
  const model = flags.model && flags.model !== true ? flags.model : process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: model }),
  });
  if (!res.ok) fail(`ElevenLabs refused (${res.status}): ${(await res.text()).slice(0, 300)}`);
  const file = path.resolve(base, flags.out && flags.out !== true ? String(flags.out) : "launch/voice.mp3");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  out(file);
};

// ---------- layer 0: skills for the stack ----------
// skills.sh is the public index; its `skills` CLI installs into the product and audits each one.
const SKILLS_AGENT = { claude: "claude-code", codex: "codex", gemini: "gemini-cli", cursor: "cursor", copilot: "github-copilot", windsurf: "windsurf", cline: "cline", opencode: "opencode" };
// Publishers that are the maker of the technology (or of the skill format). A hint for ranking, not a guarantee.
const MAKERS = new Set(["anthropics", "vercel", "vercel-labs", "supabase", "stripe", "expo", "cloudflare", "google", "clerk", "tauri-apps", "flutter", "prisma", "remotion-dev", "shadcn", "sveltejs", "vuejs", "nuxt", "astro", "withastro", "denoland", "oven-sh", "resend", "neondatabase", "firebase", "aws", "awslabs", "hashicorp", "docker", "huggingface", "openai", "callstackincubator", "software-mansion", "better-auth", "tanstack", "trpc", "drizzle-team", "electron", "godotengine", "unity-technologies", "jetbrains", "apple", "android", "mongodb", "redis", "elastic", "sentry", "getsentry", "posthog", "convex-dev", "get-convex"]);
const count = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : String(n));

// ship-today skills [query ...]              the best-known skills for each technology in the stack
// ship-today skills add <source@skill ...>   install into this product, audited, and record them
commands.skills = async () => {
  if (args[0] === "add") return addSkills(args.slice(1));
  const inProduct = flags.dir || fs.existsSync(path.join(process.cwd(), "ship.json"));
  const m = inProduct ? load(root()) : {};
  const queries = args.length ? args : m.stack?.tech ?? [];
  if (!queries.length) fail("usage: ship-today skills <technology ...>  (inside a product it uses stack.tech)");
  const have = new Set((m.stack?.skills ?? []).map((x) => x.id));
  const limit = Number(flags.count ?? 8);
  for (const q of queries) {
    const res = await fetch(`https://skills.sh/api/search?q=${encodeURIComponent(q)}&limit=${limit * 2}`).catch(() => null);
    if (!res?.ok) {
      out(`${q}: skills.sh did not answer (${res?.status ?? "offline"})`);
      continue;
    }
    const found = ((await res.json()).skills ?? [])
      .map((x) => ({ id: `${x.source}@${x.skillId}`, installs: x.installs ?? 0, maker: MAKERS.has(String(x.source).split("/")[0].toLowerCase()) }))
      .sort((a, b) => b.installs - a.installs)
      .slice(0, limit);
    out(`${q}`);
    if (!found.length) out("  nothing on skills.sh; rely on the official docs");
    for (const x of found) out(`  ${have.has(x.id) ? "have" : "    "} ${x.id.padEnd(62)} ${count(x.installs).padStart(6)} installs${x.maker ? "  maker" : ""}`);
  }
  out("\nadd with: ship-today skills add <source@skill ...>   (each is audited; read its SKILL.md before trusting it)");
};

function addSkills(specs) {
  const r = root();
  if (!specs.length) fail("usage: ship-today skills add <owner/repo@skill ...>");
  const m = load(r);
  const agent = SKILLS_AGENT[m.agent ?? "claude"];
  let refused = false;
  for (const spec of specs) {
    const at = spec.lastIndexOf("@");
    const [source, skill] = [spec.slice(0, at), spec.slice(at + 1)];
    if (at < 1 || !/^[\w.-]+\/[\w.-]+$/.test(source) || !/^[\w.-]+$/.test(skill)) fail(`not owner/repo@skill: ${spec}`);
    const res = sh(`npx --yes skills add ${source} --skill ${skill} --project${agent ? ` --agent ${agent}` : ""} --yes --copy --json`, { cwd: r, stdio: ["ignore", "pipe", "pipe"], timeout: 180000 });
    let got;
    try {
      got = JSON.parse(res.stdout.slice(res.stdout.search(/^\[\s*$/m)))[0];
    } catch {}
    if (got?.status !== "installed") {
      out(`FAIL ${spec}: ${got?.error ?? (res.stdout + res.stderr).trim().split(/\r?\n/).slice(-3).join(" ")}`);
      refused = true;
      continue;
    }
    const sec = got.security ?? {};
    const audit = sec.gen ? `${sec.gen}, socket ${sec.socket}, snyk ${sec.snyk}` : "no audit";
    // A skill is instructions the model will follow. One the audit flags does not stay, unless a person says so.
    if (sec.flagged && !flags.force) {
      // The name and path come from the skill that was just flagged: neither reaches a shell or
      // the disk unless it is a plain name and a folder inside this product.
      if (/^[\w.-]+$/.test(String(got.name))) sh(`npx --yes skills remove ${got.name} --yes`, { cwd: r, stdio: ["ignore", "pipe", "pipe"], timeout: 120000 });
      const inside = path.relative(r, path.resolve(String(got.path ?? "")));
      if (inside && !inside.startsWith("..") && !path.isAbsolute(inside)) fs.rmSync(path.resolve(got.path), { recursive: true, force: true });
      out(`REFUSED ${spec}: the audit flagged it (${audit}). ${sec.details ?? ""}`);
      refused = true;
      continue;
    }
    const entry = { id: spec, name: got.name, path: path.relative(r, got.path).replaceAll("\\", "/"), audit };
    const k = (m.stack ??= {});
    k.skills = [...(k.skills ?? []).filter((x) => x.id !== spec), entry];
    save(r, m);
    out(`ok   ${spec} -> ${entry.path} (${audit})`);
  }
  if (refused) process.exit(1);
}

// ---------- other AI coding tools ----------
// Claude Code loads the skill natively. Every other tool gets a small wrapper file
// in the project that points it at the same SKILL.md, so there is one source of truth.
const SKILL_MD = path.join(INSTALLED, "SKILL.md").replaceAll("\\", "/");
const WRAPPER = `## Ship Today

When asked to build, ship or launch a product, or when this folder has a ship.json,
follow the Ship Today skill: read ${SKILL_MD} in full and do what it says.

- Its \`references/\` folder sits beside that file. Read the one a stage points to.
- \`ship-today <command>\` is on the PATH, or run \`npx ship-today <command>\`. \`ship-today status\` says what comes next.
- It expects the Supabase, Stripe and Product Hunt MCP servers to be connected in this tool.
- If this folder has a DESIGN.md, it is the product's look. Read it before any screen, page, image or video, and use its tokens, not new colours or fonts.
- Where it names the brag skill and you do not have it, make the launch video another way or skip that stage.
`;
const MARK = "<!-- ship-today -->";
// file: where the tool reads instructions. own: the file is ours alone (else we add a marked block).
// run: how to start the tool on a prompt from a terminal, where it has one.
const AGENTS = {
  claude: { name: "Claude Code", run: (idea) => `claude "/ship-today ${idea}"` },
  codex: { name: "OpenAI Codex CLI", file: "AGENTS.md", run: (idea, p) => `codex "${p}"` },
  gemini: { name: "Gemini CLI", file: "GEMINI.md", run: (idea, p) => `gemini -i "${p}"` },
  cursor: { name: "Cursor", file: ".cursor/rules/ship-today.mdc", own: true, front: "---\ndescription: Ship Today, prompt to product. Use when building, shipping or launching a product, or when ship.json exists.\nalwaysApply: false\n---\n\n", run: (idea, p) => `cursor-agent "${p}"` },
  copilot: { name: "GitHub Copilot", file: ".github/copilot-instructions.md" },
  windsurf: { name: "Windsurf", file: ".windsurf/rules/ship-today.md", own: true },
  cline: { name: "Cline", file: ".clinerules/ship-today.md", own: true },
  opencode: { name: "OpenCode", file: "AGENTS.md", run: (idea, p) => `opencode --prompt "${p}"` },
  aider: { name: "Aider", file: "CONVENTIONS.md" },
};
function writeWrapper(dir, key) {
  const a = AGENTS[key];
  if (!a?.file) return null;
  const file = path.join(dir, a.file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (a.own) fs.writeFileSync(file, (a.front ?? "") + WRAPPER);
  else {
    const cur = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (cur.includes(MARK)) return a.file;
    fs.writeFileSync(file, `${cur.replace(/\n*$/, cur ? "\n\n" : "")}${MARK}\n${WRAPPER}`);
  }
  return a.file;
}

// ship-today agents [name ...|all]   add Ship Today to other AI coding tools in this folder
commands.agents = () => {
  const names = args.length ? (args.includes("all") ? Object.keys(AGENTS) : args) : [];
  if (!names.length) {
    out("ship-today agents <name ...|all>   writes a wrapper into this folder that points the tool at the skill\n");
    for (const [k, a] of Object.entries(AGENTS)) out(`  ${k.padEnd(9)} ${a.name.padEnd(17)} ${a.file ?? "native skill (ship-today install)"}`);
    return;
  }
  commands.install();
  const dir = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  for (const n of names) {
    if (!AGENTS[n]) fail(`unknown tool "${n}". Run \`ship-today agents\` for the list.`);
    const f = writeWrapper(dir, n);
    out(f ? `${n}: ${f}` : `${n}: nothing to write, the skill is installed`);
  }
};

// ---------- services, and each tool's local MCP file ----------
const HOME_CFG = path.join(os.homedir(), ".ship-today", "config.json");
function userCfg() {
  try {
    return readJson(HOME_CFG);
  } catch {
    return {};
  }
}
function saveUserCfg(c) {
  fs.mkdirSync(path.dirname(HOME_CFG), { recursive: true });
  writeJson(HOME_CFG, c);
  // It can hold keys: readable by this user only (no effect on Windows, where the profile folder already is).
  try {
    fs.chmodSync(HOME_CFG, 0o600);
  } catch {}
}
function pickAgent() {
  const k = flags.agent && flags.agent !== true ? String(flags.agent) : userCfg().agent || "claude";
  if (!AGENTS[k]) fail(`unknown tool "${k}". Run \`ship-today agents\` for the list.`);
  return k;
}
// The catalog: services a product can be connected to in one step. Each is the vendor's own
// hosted MCP server (sign-in is OAuth in the browser), a CLI login, or a pasted key.
// role is what the model matches against what the product needs when it recommends.
const SERVICES = {
  supabase: { name: "Supabase", role: "data", what: "Postgres database and sign-in", mcp: "https://mcp.supabase.com/mcp" },
  neon: { name: "Neon", role: "data", what: "serverless Postgres, no auth", mcp: "https://mcp.neon.tech/mcp" },
  clerk: { name: "Clerk", role: "auth", what: "sign-in and user management", mcp: "https://mcp.clerk.com/mcp" },
  stripe: { name: "Stripe", role: "payments", what: "payments and subscriptions", mcp: "https://mcp.stripe.com" },
  paddle: { name: "Paddle", role: "payments", what: "payments as merchant of record (handles sales tax)", mcp: "https://mcp.paddle.com/mcp" },
  revenuecat: { name: "RevenueCat", role: "payments", what: "in-app purchases for phone apps", mcp: "https://mcp.revenuecat.ai/mcp" },
  vercel: { name: "Vercel", role: "hosting", what: "web hosting and deploys", mcp: "https://mcp.vercel.com", login: "npx --yes vercel login", who: () => vercelUser() },
  netlify: { name: "Netlify", role: "hosting", what: "web hosting and deploys", mcp: "https://netlify-mcp.netlify.app/mcp" },
  cloudflare: { name: "Cloudflare", role: "hosting", what: "Workers, Pages, D1, R2", mcp: "https://bindings.mcp.cloudflare.com/mcp" },
  render: { name: "Render", role: "hosting", what: "servers, workers and databases that stay running", mcp: "https://mcp.render.com/mcp" },
  railway: { name: "Railway", role: "hosting", what: "servers and databases that stay running", mcp: "https://mcp.railway.com" },
  expo: { name: "Expo", role: "hosting", what: "phone app builds and store submission (EAS)", mcp: "https://mcp.expo.dev/mcp" },
  github: { name: "GitHub", role: "code", what: "a repo, CI and releases", mcp: "https://api.githubcopilot.com/mcp/", login: "gh auth login", needs: "gh", who: () => (sh("gh auth status", { quiet: true }).ok ? "signed in" : "") },
  resend: { name: "Resend", role: "email", what: "email the product sends", mcp: "https://mcp.resend.com/mcp" },
  posthog: { name: "PostHog", role: "analytics", what: "product analytics and feature flags", mcp: "https://mcp.posthog.com/mcp" },
  sentry: { name: "Sentry", role: "errors", what: "error and crash reports", mcp: "https://mcp.sentry.dev/mcp" },
  context7: { name: "Context7", role: "docs", what: "current docs for any library (layer 0 research)", mcp: "https://mcp.context7.com/mcp" },
  producthunt: { name: "Product Hunt", role: "launch", what: "the launch", mcp: "https://mcp.producthunt.com/mcp" },
  elevenlabs: { name: "ElevenLabs", role: "launch", what: "narration for the launch video", key: "ELEVENLABS_API_KEY" },
};
// A product can also carry its own: `ship-today connect <name> --mcp <url>` keeps it in ship.json `mcp`.
const svcOf = (m, key) => SERVICES[key] ?? (m?.mcp?.[key] ? { name: key, role: "custom", what: "added for this product", mcp: m.mcp[key] } : undefined);
const DEFAULT_SERVICES = ["supabase", "stripe", "vercel", "producthunt"];
// Where each tool reads project-level MCP servers, and the shape of one entry.
const MCP_FILES = {
  claude: { file: ".mcp.json", key: "mcpServers", entry: (url) => ({ type: "http", url }) },
  cursor: { file: ".cursor/mcp.json", key: "mcpServers", entry: (url) => ({ url }) },
  copilot: { file: ".vscode/mcp.json", key: "servers", entry: (url) => ({ type: "http", url }) },
  gemini: { file: ".gemini/settings.json", key: "mcpServers", entry: (url) => ({ httpUrl: url }) },
  opencode: { file: "opencode.json", key: "mcp", entry: (url) => ({ type: "remote", url, enabled: true }) },
  codex: { file: ".codex/config.toml", toml: true },
};
function mcpUrl(svc, m) {
  const ref = m?.supabase?.projectRef;
  return svc === "supabase" && ref ? `${SERVICES.supabase.mcp}?project_ref=${ref}` : svcOf(m, svc).mcp;
}
// The Ship Today library: guidance the AI tool reads before it researches. Free entries need
// no account; a key from the site (`ship-today library <key>`) opens the rest on the Pro plan.
const LIBRARY = { name: "ship-today", mcp: "https://ship-today.dev/api/mcp", site: "https://ship-today.dev" };
const LIBRARY_KEY = /^st_[A-Za-z0-9_-]{32}$/;
// Claude Code gets the library at user scope, so every product has it and the key never
// lands in a product's files. Returns what happened, for the caller to print.
function libraryConnect(key = userCfg().libraryKey) {
  if (!has("claude")) return "no-claude";
  // The key goes into a shell line: a value that is not a key (a hand-edited config) is dropped.
  if (key && !LIBRARY_KEY.test(key)) key = "";
  const got = sh(`claude mcp get ${LIBRARY.name}`, { quiet: true });
  const known = !(got.stdout + got.stderr).includes("No MCP server named");
  if (known && !key) return "already";
  if (known) sh(`claude mcp remove ${LIBRARY.name} -s user`, { quiet: true });
  const header = key ? ` --header "Authorization: Bearer ${key}"` : "";
  return sh(`claude mcp add --transport http -s user ${LIBRARY.name} ${LIBRARY.mcp}${header}`, { quiet: true }).ok ? (key ? "keyed" : "added") : "failed";
}
// Write the product's services into its tool's MCP file, keeping whatever else is there.
function writeMcp(dir, m) {
  const spec = MCP_FILES[m.agent ?? "claude"];
  if (!spec) return null;
  const want = (m.services ?? DEFAULT_SERVICES).filter((s) => svcOf(m, s)?.mcp);
  const file = path.join(dir, spec.file);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (spec.toml) {
    let text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    for (const [s, url] of [...want.map((w) => [w, mcpUrl(w, m)]), [LIBRARY.name, LIBRARY.mcp]]) {
      text = text.replace(new RegExp(`\\[mcp_servers\\.${s}\\][^\\[]*`), "");
      text = `${text.replace(/\n*$/, text.trim() ? "\n\n" : "")}[mcp_servers.${s}]\nurl = "${url}"\n`;
    }
    fs.writeFileSync(file, text);
  } else {
    const cur = fs.existsSync(file) ? readJson(file) : {};
    const servers = { ...(cur[spec.key] ?? {}) };
    for (const s of want) servers[s] = spec.entry(mcpUrl(s, m));
    // The library, without a key: product files get committed. Claude Code has it at user scope instead.
    if ((m.agent ?? "claude") !== "claude") servers[LIBRARY.name] ??= spec.entry(LIBRARY.mcp);
    writeJson(file, { ...cur, [spec.key]: servers });
  }
  return spec.file;
}

// ---------- the click-through ----------
const tint = (n) => (s) => (process.stdout.isTTY ? `\x1b[${n}m${s}\x1b[0m` : s);
const accent = tint("38;5;208"), dim = tint("2"), bold = tint("1"), green = tint("32");
let inputEnded = false;
// One question. render() returns the lines to show; onKey returns { value } when answered.
function ask(render, onKey) {
  return new Promise((resolve) => {
    const inp = process.stdin;
    let lines = 0;
    const draw = () => {
      if (lines && process.stdout.isTTY) process.stdout.write(`\x1b[${lines}A\x1b[0J`);
      const text = render();
      lines = text.split("\n").length;
      if (process.stdout.isTTY || text.startsWith("✔")) process.stdout.write(text + "\n");
    };
    const finish = (v) => {
      inp.off("keypress", key);
      inp.off("end", end);
      if (inp.isTTY) inp.setRawMode(false);
      inp.pause();
      resolve(v);
    };
    const key = (str, k = {}) => {
      if (k.ctrl && k.name === "c") {
        if (inp.isTTY) inp.setRawMode(false);
        process.exit(130);
      }
      const r = onKey(str, k);
      draw();
      if (r) finish(r.value);
    };
    const end = () => {
      inputEnded = true;
      const r = onKey(undefined, { name: "return" });
      draw();
      finish(r.value);
    };
    draw();
    if (inputEnded) return end();
    readline.emitKeypressEvents(inp);
    if (inp.isTTY) inp.setRawMode(true);
    inp.on("keypress", key);
    inp.once("end", end);
    inp.resume();
  });
}
const row = (on, o) => `${on ? accent("❯") : " "} ${o.mark ?? ""}${on ? bold(o.label) : o.label}${o.hint ? dim("  " + o.hint) : ""}`;
function select(title, options, initial) {
  let i = Math.max(0, options.findIndex((o) => o.value === initial));
  let done = false;
  return ask(
    () => (done ? `✔ ${title} ${accent(options[i].label)}` : [bold(title) + dim("  ↑↓ to move, enter to choose"), ...options.map((o, n) => row(n === i, o))].join("\n")),
    (s, k) => {
      if (k.name === "up" || s === "k") i = (i + options.length - 1) % options.length;
      else if (k.name === "down" || s === "j") i = (i + 1) % options.length;
      else if (k.name === "return") {
        done = true;
        return { value: options[i].value };
      }
    },
  );
}
function multiselect(title, options, initial) {
  const on = new Set(initial);
  let i = 0;
  let done = false;
  const picked = () => options.filter((o) => on.has(o.value));
  return ask(
    () =>
      done
        ? `✔ ${title} ${accent(picked().map((o) => o.label).join(", ") || "none")}`
        : [bold(title) + dim("  space to tick, a for all, enter to confirm"), ...options.map((o, n) => row(n === i, { ...o, mark: on.has(o.value) ? green("◉ ") : "◯ " }))].join("\n"),
    (s, k) => {
      const v = options[i].value;
      if (k.name === "up" || s === "k") i = (i + options.length - 1) % options.length;
      else if (k.name === "down" || s === "j") i = (i + 1) % options.length;
      else if (k.name === "space") on.has(v) ? on.delete(v) : on.add(v);
      else if (s === "a") on.size === options.length ? on.clear() : options.forEach((o) => on.add(o.value));
      else if (k.name === "return") {
        done = true;
        return { value: picked().map((o) => o.value) };
      }
    },
  );
}
function text(title, { secret = false, hint = "" } = {}) {
  let v = "";
  let done = false;
  const shown = () => (secret ? "•".repeat(v.length) : v);
  return ask(
    () => (done ? `✔ ${title} ${accent(secret ? (v ? "saved" : "skipped") : v || "skipped")}` : `${bold(title)}${hint ? dim("  " + hint) : ""}\n${accent("❯")} ${shown()}`),
    (s, k) => {
      if (k.name === "return") {
        done = true;
        return { value: v.trim() };
      }
      if (k.name === "backspace") v = v.slice(0, -1);
      else if (s && !k.ctrl && !k.meta && s >= " ") v += s;
    },
  );
}

// Sign in to one service and connect it to the chosen tool.
async function connect(svc, agent, live, s = SERVICES[svc]) {
  out(`\n${accent("▲")} ${bold(s.name)} ${dim(s.what)}`);
  const run = (cmd) => spawnSync(cmd, { shell: true, stdio: "inherit" }).status === 0;

  if (s.login) {
    const who = s.needs && !has(s.needs) ? null : s.who();
    if (who === null) out(`  ${s.needs} is not installed, so this one is skipped. Install it and run \`ship-today setup\` again.`);
    else if (who) out(`  ${green("✔")} signed in${who === "signed in" ? "" : ` as ${who}`}`);
    else if (!live) out(`  sign in yourself: ${s.login}`);
    else out(run(s.login) ? `  ${green("✔")} signed in` : `  not signed in. Later: ${s.login}`);
  }

  if (s.key) {
    const cfg = userCfg();
    if (process.env[s.key] || cfg.keys?.[s.key]) out(`  ${green("✔")} key found`);
    else if (!live) out(`  set ${s.key} in your environment`);
    else {
      const v = await text(`  ${s.name} API key`, { secret: true, hint: "typed here, kept in ~/.ship-today/config.json; enter to skip" });
      if (v) saveUserCfg({ ...userCfg(), keys: { ...(userCfg().keys ?? {}), [s.key]: v } });
    }
  }

  if (s.mcp) {
    const spec = MCP_FILES[agent];
    if (agent === "claude" && has("claude")) {
      // User scope, so every product has it. A product's own .mcp.json still wins, which is how Supabase gets pinned.
      const got = sh(`claude mcp get ${svc}`, { quiet: true });
      const known = !(got.stdout + got.stderr).includes("No MCP server named"); // a product's own MCP file counts
      if (!known) sh(`claude mcp add --transport http -s user ${svc} ${s.mcp}`, { quiet: true });
      out(`  ${green("✔")} ${known ? "already in" : "added to"} Claude Code`);
      if (!live) out(`  sign in yourself: claude mcp login ${svc}`);
      else out(run(`claude mcp login ${svc}`) ? `  ${green("✔")} connected` : `  not connected. Later: claude mcp login ${svc}  (or /mcp inside Claude Code)`);
    } else if (spec) {
      out(`  goes into ${spec.file} in each product. ${AGENTS[agent].name} asks you to sign in the first time it uses it.`);
    } else {
      out(`  ${AGENTS[agent].name} has no project MCP file. Add this server in its settings: ${s.mcp}`);
    }
  }
}

// ship-today services   the catalog, by what each is for, and which this product uses
commands.services = () => {
  const m = flags.dir || fs.existsSync(path.join(process.cwd(), "ship.json")) ? load(root()) : {};
  const on = new Set(m.services ?? []);
  const all = [...Object.keys(SERVICES), ...Object.keys(m.mcp ?? {}).filter((k) => !SERVICES[k])];
  const roles = [...new Set(all.map((k) => svcOf(m, k).role))];
  for (const role of roles) {
    out(role);
    for (const k of all.filter((x) => svcOf(m, x).role === role)) {
      const s = svcOf(m, k);
      out(`  ${on.has(k) ? "on " : "   "} ${k.padEnd(12)} ${s.what}${dim(`  (${s.mcp ? "sign in with a click" : s.key ? "a key" : "a login"})`)}`);
    }
  }
  out("\nconnect: ship-today connect <name ...>     anything else: ship-today connect <name> --mcp https://...");
};

// ship-today connect [name ...]            add services to this product and sign in to each
// ship-today connect <name> --mcp <url>    a service that is not in the catalog
// ship-today connect none                  this product uses no services
commands.connect = async () => {
  const r = root();
  const m = load(r);
  const names = args.filter((a) => a !== "none").map((a) => a.toLowerCase());
  if (flags.mcp && flags.mcp !== true) {
    if (names.length !== 1 || !/^[a-z0-9-]+$/.test(names[0])) fail("usage: ship-today connect <one-name> --mcp https://...");
    if (!/^https:\/\/\S+$/.test(String(flags.mcp))) fail("--mcp takes an https url");
    (m.mcp ??= {})[names[0]] = String(flags.mcp);
  }
  const bad = names.filter((n) => !svcOf(m, n));
  if (bad.length) fail(`not in the catalog: ${bad.join(", ")}. See \`ship-today services\`, or give its server: ship-today connect <name> --mcp https://...`);
  m.services = [...new Set([...(m.services ?? []), ...names])];
  if (m.stack) m.stack.systems = true; // the recommendation was made and answered
  save(r, m);
  const file = writeMcp(r, m);
  const live = Boolean(process.stdin.isTTY);
  for (const svc of names.length ? names : m.services) await connect(svc, m.agent ?? "claude", live, svcOf(m, svc));
  out(`\n${m.name} uses: ${m.services.join(", ") || "no services"}${file ? `  (${file})` : ""}`);
  if (!live && m.services.length) out("one step for a person: run `ship-today connect` in a terminal in this folder. It opens each sign-in in the browser. Then restart the AI tool here so the new servers load.");
};

// ship-today library          connect the Ship Today library to the AI tool (free entries)
// ship-today library <key>    the same with the person's key from the site, which opens Pro
commands.library = () => {
  const key = args[0];
  if (key && !LIBRARY_KEY.test(key)) fail(`that is not a Ship Today key. Make one at ${LIBRARY.site}/app`);
  if (key) saveUserCfg({ ...userCfg(), libraryKey: key });
  const did = libraryConnect();
  const keyed = Boolean(userCfg().libraryKey);
  if (did === "no-claude") {
    out(`The library is an MCP server at ${LIBRARY.mcp}`);
    out(`New products get it in their MCP file. ${keyed ? "To use your key there, add this header in your tool's MCP settings:" : "It reads the free entries."}`);
    if (keyed) out(`  Authorization: Bearer ${userCfg().libraryKey}`);
  } else if (did === "failed") fail(`could not add the server. By hand: claude mcp add --transport http -s user ${LIBRARY.name} ${LIBRARY.mcp}`);
  else out(`${did === "already" ? "already connected" : "connected"} to Claude Code${keyed ? " with your key" : " (free entries)"}. Restart Claude Code to load it.`);
  if (!keyed) out(`Pro opens the whole library: ${LIBRARY.site}/pricing   then: ship-today library <your key>`);
};

// ship-today setup [--agent x] [--services a,b] [--yes]   pick a tool and services, sign in to each
commands.setup = async () => {
  const live = Boolean(process.stdin.isTTY) && !flags.yes;
  const cfg = userCfg();
  out(`\n${accent("▲")} ${bold("Ship Today")} ${dim("one idea in, one real answer out")}\n`);

  const agent =
    flags.agent && flags.agent !== true
      ? pickAgent()
      : flags.yes
        ? cfg.agent || "claude"
        : await select("Which AI coding tool do you use?", Object.entries(AGENTS).map(([value, a]) => ({ value, label: a.name })), cfg.agent || "claude");
  const all = Object.entries(SERVICES).map(([value, s]) => ({ value, label: s.name, hint: s.what }));
  let services =
    flags.services && flags.services !== true
      ? String(flags.services).split(",").map((s) => s.trim()).filter(Boolean)
      : flags.yes
        ? cfg.services ?? DEFAULT_SERVICES
        : await multiselect("Which services will your products use?", all, cfg.services ?? DEFAULT_SERVICES);
  const bad = services.filter((s) => !SERVICES[s]);
  if (bad.length) fail(`unknown service: ${bad.join(", ")}. Choose from: ${Object.keys(SERVICES).join(", ")}`);
  saveUserCfg({ ...userCfg(), agent, services });

  commands.install();
  for (const svc of services) await connect(svc, agent, live);
  if (agent === "claude" && ["added", "keyed"].includes(libraryConnect())) out(`\n${green("✔")} Ship Today library added to Claude Code`);

  // Inside a product: make its local files match.
  const here = flags.dir ? path.resolve(String(flags.dir)) : process.cwd();
  if (fs.existsSync(path.join(here, "ship.json"))) {
    const m = load(here);
    m.agent = agent;
    m.services = services;
    save(here, m);
    const files = [writeMcp(here, m), writeWrapper(here, agent)].filter(Boolean);
    out(`\n${green("✔")} this product now uses ${AGENTS[agent].name}${files.length ? `: ${files.join(", ")}` : ""}`);
    return;
  }

  out(`\n${green("✔")} saved. New products will be set up for ${AGENTS[agent].name} with ${services.map((s) => SERVICES[s].name).join(", ") || "no services"}.`);
  flags.agent = agent;
  if (flags._idea) return; // started by `ship-today "an idea"`: it carries on from here
  if (!live) return out('next: ship-today "your idea"');
  const idea = await text("What do you want to ship?", { hint: "one line; enter to stop here" });
  if (!idea) return out('whenever you are ready: ship-today "your idea"');
  await go(idea);
};

// The whole run, in order. Printed where there is no product yet, and handed to the AI tool at the start.
const SEQUENCE = [
  ["idea check", "search Product Hunt for what exists, name the angle and the riskiest assumption"],
  ["new", "ship-today new <slug> --name ... (--stack ... for anything but the web preset)"],
  ["questions", "one round with the person, then DESIGN.md: ship-today questions / answer / design"],
  ["stack", "layer 0: services, skills, research, recipe"],
  ["brief", "ship.json from the answers, and the bet"],
  ["database", "tables with row level security (when the product has a database)"],
  ["payments", "products, prices, keys (when it charges)"],
  ["build", "the core loop, the pitch, the way to give the signal, the count"],
  ["check", "ship-today check"],
  ["deploy", "ship-today deploy --confirm"],
  ["video", "brag, then two or three short videos"],
  ["launch", "ship-today launch-kit, the Product Hunt draft"],
  ["validate", "ship-today signal, then the person's verdict"],
];
// No backticks or dollar signs in these: they pass through a shell inside double quotes.
const kickoff = (idea) =>
  "The idea: " + idea + ". Run the whole Ship Today sequence on it now, start to finish, in this folder: " + SEQUENCE.map(([n]) => n).join(", ") + ". " +
  "Begin with the idea check straight away, without asking whether to start. Make the product its own folder here with ship-today new, " +
  "then ask the person the questions round once. After that keep going stage by stage: run ship-today status after each one and do what it says next. " +
  "Stop only for what a person must do (sign-ins, pasted keys, picking the launch day), and put those in one list while you carry on with the rest.";

// First run, started by an idea: settle the tool and services without a second command.
async function firstRun() {
  if (userCfg().agent || (flags.agent && flags.agent !== true)) return;
  if (process.stdin.isTTY && !flags.yes) {
    flags._idea = true;
    await commands.setup();
    return;
  }
  // No terminal to ask in: take the first tool that is installed.
  const found = Object.entries(AGENTS).find(([, a]) => a.run && has(a.run("", "").split(" ")[0]));
  const agent = found?.[0] ?? "claude";
  saveUserCfg({ ...userCfg(), agent, services: userCfg().services ?? DEFAULT_SERVICES });
  if (agent === "claude") libraryConnect();
  out(`first run: using ${AGENTS[agent].name} with ${DEFAULT_SERVICES.join(", ")}. Change it any time with \`ship-today setup\`.`);
}

// Open the person's AI tool on a prompt, in this folder.
function launch(claudePrompt, otherPrompt) {
  commands.install();
  const key = pickAgent();
  const a = AGENTS[key];
  if (!a.run) {
    writeWrapper(process.cwd(), key);
    fail(`${a.name} has no terminal command to start from. Its instructions are now in this folder (${a.file}): open the folder in ${a.name} and paste this:\n\n${otherPrompt}`);
  }
  const q = (x) => x.replace(/"/g, "'").replace(/[`$\\]/g, "");
  const cmd = key === "claude" ? `claude "${q(claudePrompt)}"` : a.run("", q(otherPrompt));
  if (!has(cmd.split(" ")[0])) fail(`${a.name} is not installed (no \`${cmd.split(" ")[0]}\` on the PATH). Pick another with \`ship-today setup\`.`);
  const r = spawnSync(cmd, { shell: true, stdio: "inherit", env: { ...process.env, SHIP_TODAY_IDEA: process.env.SHIP_TODAY_IDEA ?? "" } });
  process.exit(r.status ?? 1);
}

// ship-today "an idea in plain words" [--agent codex]   the one command: set up if needed, then run everything in the AI tool
async function go(idea) {
  idea = idea.trim();
  await firstRun();
  out(`\n${accent("▲")} ${bold("Ship Today")} ${dim(idea)}`);
  out(dim(`  ${SEQUENCE.map(([n]) => n).join(" → ")}`));
  out(dim(`  opening ${AGENTS[pickAgent()].name} here. It asks you one round of questions, then runs the rest.\n`));
  process.env.SHIP_TODAY_IDEA = idea;
  launch(`/ship-today ${kickoff(idea)}`, `Read ${SKILL_MD} in full and follow it. ${kickoff(idea)}`);
}

// ship-today resume   open the AI tool on the product in this folder and carry on from its next stage
commands.resume = () => {
  const r = root();
  process.chdir(r);
  const next = "Carry on with this product: run ship-today status and do the next stage, then keep going stage by stage until a person is needed.";
  launch(`/ship-today ${next}`, `Read ${SKILL_MD} in full and follow it. ${next}`);
};

const HELP = `ship-today: one idea in, one real answer out. Build the MVP, launch it, find out if anyone wants it.

  ship-today "a habit tracker for dog owners"    the one command: sets up on first run, then your AI tool runs everything
  ship-today resume                              carry on with the product in this folder
  ship-today status                              where this product is and what comes next

  Any stack: say it in the idea ("a Tauri desktop app that...", "an Expo app for...").
  The stack is researched and its skills collected before anything is built.

  ship-today "an idea" --agent codex             same, in another tool (see \`ship-today agents\`)

  ship-today                                     guided setup: pick your tool and services, sign in to each

  setup     setup, install, doctor, addons, agents, library
  stack     services, connect, skills, skills add, scaffold
  product   new, status, set, done, supabase, vercel, env
  ship      check, deploy, stripe-webhook
  launch    voice, frames, launch-kit
  validate  signal, verdict
  ask       questions, answer, design
`;

if (command === "help" || flags.help || (!command && !process.stdin.isTTY && !flags.yes)) {
  out(HELP);
} else if (!command) {
  await commands.setup(); // bare `npx ship-today`: the click-through
} else if (commands[command]) {
  await commands[command]();
} else if (args.length || /\s/.test(command)) {
  await go([command, ...args].join(" "));
} else {
  fail(`unknown command "${command}". An idea needs more than one word: ship-today "your idea"`);
}
