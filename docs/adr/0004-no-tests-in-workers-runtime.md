# 0004: No tests in the Workers runtime

## Context

Tests run in plain Vitest on Node ([ADR 0002](0002-typescript-tooling.md)). Running them in the
Workers runtime (workerd) with `@cloudflare/vitest-pool-workers` was considered.

## Decision

Keep testing on Node. Arguments:

- `@cloudflare/vitest-pool-workers` (0.23.0) requires Vitest 4; the project uses Vitest 5, so
  Vitest would have to be downgraded.
- V8 coverage does not work in workerd; coverage would need Istanbul
  (`@vitest/coverage-istanbul`), another dependency.
- Little to gain: the bot only uses web-standard APIs (`fetch`, `Request`, `Response`), which
  behave the same on Node and Workers.
- Whether the Worker bundles is already checked by `npm run deploy:dry-run` (`wrangler deploy --dry-run`).
- A manual check in Telegram after the first deployment covers the rest more cheaply.

## Consequences

- Workers-specific runtime behaviour is not covered by automated tests.
- Revisit if the pool supports the project's Vitest version or the bot starts using
  Workers-specific APIs (bindings, KV, …).
