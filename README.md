# whoami-bot

Telegram bot that tells you Telegram IDs. Write it a private message and it replies with your own
ID; with the buttons **Choose user**, **Choose group** and **Choose channel** you pick a user,
group or channel and get its ID. Full behaviour: [SPEC.md](SPEC.md).

Runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/) and receives updates
via a webhook. Built with TypeScript and [grammY](https://grammy.dev).

## Requirements

- Node.js 26 and npm
- A Cloudflare account (the free plan is enough)
- A bot token from [@BotFather](https://t.me/BotFather)

## Configuration

| Variable         | Where                                  | Purpose                                                                  |
| ---------------- | -------------------------------------- | ------------------------------------------------------------------------ |
| `BOT_TOKEN`      | Worker secret, `.dev.vars`             | Bot token from @BotFather                                                |
| `WEBHOOK_SECRET` | Worker secret, `.dev.vars`             | Secret Telegram sends with every update (1-256 chars: `A-Z a-z 0-9 _ -`) |
| `WEBHOOK_URL`    | `.dev.vars` (only for `npm run setup`) | Public URL of the deployed Worker                                        |

Copy `.dev.vars.example` to `.dev.vars` and fill it in. `.dev.vars` is gitignored.

## Deployment

**Bot token:** In Telegram, open [@BotFather](https://t.me/BotFather), send `/newbot`, choose a
name and a username (it must end in `bot`) and copy the token. More in the
[Telegram docs](https://core.telegram.org/bots/features#creating-a-new-bot).

**Webhook secret:** Generate one with

```sh
openssl rand -hex 32
```

Then deploy:

```sh
npm install
npx wrangler login
npx wrangler secret put BOT_TOKEN
npx wrangler secret put WEBHOOK_SECRET
npm run deploy
```

`npm run deploy` prints the Worker's URL. Put it into `WEBHOOK_URL` in `.dev.vars`, then run once:

```sh
npm run setup
```

This sets the webhook, the command menu and the bot's descriptions. Run it again only when one
of them changes (e.g. a new `WEBHOOK_SECRET` or a changed description). `WEBHOOK_SECRET` in
`.dev.vars` must be the same as the Worker secret.

## Development

| Task                   | Command                                   |
| ---------------------- | ----------------------------------------- |
| Run locally            | `npm run dev`                             |
| Type check             | `npm run typecheck`                       |
| Regenerate `Env` types | `npm run types`                           |
| Lint (fix)             | `npm run lint` (`npm run lint:fix`)       |
| Format (check)         | `npm run format` (`npm run format:check`) |
| Tests (with coverage)  | `npm test` (`npm run test:coverage`)      |

`npm run dev` serves the Worker locally with the values from `.dev.vars`. Telegram can only
reach it through a public tunnel; tests don't need Telegram at all.

Run `npm run types` after changing `wrangler.jsonc`; it regenerates `worker-configuration.d.ts`.

Design decisions are in [docs/adr/](docs/adr/).
