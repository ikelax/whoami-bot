# AGENTS.md

Telegram bot that tells users their Telegram ID. TypeScript + grammY, hosted on Cloudflare
Workers. User-facing setup and usage live in [README.md](README.md); bot behaviour in
[SPEC.md](SPEC.md) (the source of truth for what the bot does); design decisions in
[docs/adr/](docs/adr/).

## Stack

- Cloudflare Workers (module syntax), deployed and run locally with Wrangler
- Node.js 26 (current LTS) for tooling and the setup script, latest stable TypeScript (strict)
- Package manager: npm — never use yarn, pnpm or bun
- [grammY](https://grammy.dev) for the Telegram Bot API; webhooks via
  `webhookCallback(bot, "cloudflare-mod", { secretToken })` (no web framework)
- Vitest for unit and integration tests
- ESLint (typescript-eslint) for linting, Prettier for formatting

## Commands

<!-- TODO: keep in sync with package.json scripts -->

| Task                           | Command                                                        |
| ------------------------------ | -------------------------------------------------------------- |
| Run locally                    | `npm run dev` (`wrangler dev`)                                 |
| Deploy                         | `npm run deploy` (`wrangler deploy --secrets-file .prod.vars`) |
| Deploy dry run                 | `npm run deploy:dry-run` (`wrangler deploy --dry-run`)         |
| Telegram setup, test bot       | `npm run setup`                                                |
| Telegram setup, production bot | `npm run setup:prod`                                           |
| Type check                     | `npm run typecheck`                                            |
| Regenerate `Env` types         | `npm run types`                                                |
| Lint (fix)                     | `npm run lint` (`npm run lint:fix`)                            |
| Format (check)                 | `npm run format` (`npm run format:check`)                      |
| All tests                      | `npm test`                                                     |
| Single test file               | `npm test -- path/to/file.test.ts`                             |
| Coverage                       | `npm run test:coverage`                                        |

## Definition of done

1. `typecheck`, `lint`, `format:check` and `test:coverage` all pass, and
   `npm run deploy:dry-run` succeeds.
2. New or changed behaviour is covered by tests; bug fixes start with a failing test.
3. Coverage stays at 100% (Vitest threshold 100%).
4. Docs are updated (TSDoc, README, ADR — see [Documentation](#documentation)).

## TypeScript

- `strict: true` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noImplicitReturns`,
  `noPropertyAccessFromIndexSignature`, `allowUnusedLabels: false`, `allowUnreachableCode: false`,
  `verbatimModuleSyntax`.
- No `any`. Use `unknown` and narrow.
- No non-null assertions (`!`) and no `@ts-ignore`. If unavoidable, use
  `@ts-expect-error` with a comment explaining why.
- Named exports only. Exception: the Worker entry's `export default { fetch }`, which Workers
  requires.

## Linting and formatting

- ESLint uses typescript-eslint `strictTypeChecked` + `stylisticTypeChecked`;
  `eslint-config-prettier` disables formatting rules.
- Never disable a rule file-wide. Single-line `eslint-disable-next-line <rule>` only, with a reason.
- Don't hand-format; run Prettier.

## Keep it simple

The bot is tiny; keep the code tiny too.

- Few modules with clear jobs: `src/bot.ts` (grammY handlers, messages, keyboard),
  `src/index.ts` (Worker entry: `fetch` handler, webhook), `scripts/setup.ts` (sets webhook,
  commands and descriptions). Don't split a module or add an abstraction until there is a real second use.
- No interfaces, ports or dependency-injection parameters just to make code testable. Test
  through real seams instead (see [Testing](#testing)).
- Don't add tooling or dependencies for what a few lines of code or tests can do.

## grammY on Cloudflare Workers

- Use grammY's plain `Context`; no sessions, no custom context type.
- Keep handlers thin: read input from `ctx` → reply.
- Never call `bot.start()` (no long polling on Workers). Webhook, commands and descriptions
  are set by `scripts/setup.ts`, never at request time.
- `bot.catch` does not apply with webhooks. All handlers sit behind one
  `bot.errorBoundary(handler)` that logs the error with `console.error` (visible in Workers logs).
- Create the bot once per isolate (module-level cache), so `getMe` runs once and not on every
  update.
- Configuration comes from the Worker's `env` binding, typed by `wrangler types`. The production
  bot's values are in `.prod.vars`: `npm run deploy` uploads them as Worker secrets and
  `npm run setup:prod` sets the webhook with them. Locally, a separate test bot is used: its
  values are in `.dev.vars`.
  Never use `process.env` in Worker code; only `scripts/setup.ts` reads `process.env`.

## Testing

- Unit tests sit next to the code as `*.test.ts`; integration tests go in `tests/integration/`.
- Tests run in plain Vitest (Node), no Workers runtime needed.
- Tests never call the real Telegram API. For bot tests:
  - construct the bot with a fixed `botInfo` (skips `getMe`),
  - intercept outgoing calls with an API transformer (`bot.api.config.use(...)`),
  - feed fake updates via `bot.handleUpdate(update)` and assert on recorded calls.
- Test the Worker entry by calling its `fetch` with a `Request` (with and without the correct
  secret token).
- Prefer a few clear example cases over many; no property-based testing.
- Test behaviour, not implementation details. No snapshot tests for logic.

## Documentation

- TSDoc on every exported function, type and constant: what it does and why, not how.
- README: setup, configuration (secrets and vars), running, deployment. Update it whenever
  commands or configuration change.
- Architecture, dependency and tooling decisions are recorded as ADRs in
  `docs/adr/NNNN-short-title.md` (sections: Context, Decision, Consequences).
  Accepted ADRs are never edited; supersede them with a new one.

## Boundaries

- Never commit secrets. `.dev.vars`, `.prod.vars` and `.env` are gitignored; document every
  variable in `.dev.vars.example` and `.prod.vars.example`.
- Ask before adding or removing dependencies or changing tsconfig, ESLint, Prettier, Vitest,
  Wrangler or CI config. Propose the change and, if accepted, add an ADR.
- Never lower the coverage threshold or disable lint rules to make checks pass. Fix the code instead.
