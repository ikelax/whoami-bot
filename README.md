# whoami-bot

Telegram bot that tells you Telegram IDs. Write it a private message and it replies with your own
ID; with the buttons **Choose user**, **Choose group** and **Choose channel** you pick a user,
group or channel and get its ID. Full behaviour: [SPEC.md](SPEC.md).

Runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/) and receives updates
via a webhook. Built with TypeScript and [grammY](https://grammy.dev).

## Requirements

- Node.js 26 and npm
- A Cloudflare account (the free plan is enough)
- A bot from [@BotFather](https://t.me/BotFather); for local testing a second one, see [Bots](#bots)

## Bots

The Worker needs a **production bot**. For [local testing](#local-testing), create a second
**test bot**. A webhook is set per bot, so testing never affects the production bot.

To create a bot, open [@BotFather](https://t.me/BotFather) in Telegram, send `/newbot`, choose a
name and a username (it must end in `bot`) and copy the token. More in the
[Telegram docs](https://core.telegram.org/bots/features#creating-a-new-bot).

Generate a webhook secret for each bot with

```sh
openssl rand -hex 32
```

Get each bot's info once with `getMe` and put its `result` as one line of JSON, in single quotes,
into `BOT_INFO` ([ADR 0009](docs/adr/0009-bot-info-from-a-secret.md)):

```sh
curl "https://api.telegram.org/bot<token>/getMe"
```

In the JSON, write `'` as `\u0027` and `$` as `\u0024`. Otherwise Wrangler does not read the
value correctly and the Worker fails on every request.

Get it again whenever the bot's name or username changes.

## Configuration

| Variable         | Where                                      | Purpose                                                                  |
| ---------------- | ------------------------------------------ | ------------------------------------------------------------------------ |
| `BOT_TOKEN`      | `.prod.vars`, `.dev.vars`                  | Bot token from @BotFather                                                |
| `WEBHOOK_SECRET` | `.prod.vars`, `.dev.vars`                  | Secret Telegram sends with every update (1-256 chars: `A-Z a-z 0-9 _ -`) |
| `BOT_INFO`       | `.prod.vars`, `.dev.vars`                  | The bot's info, the `result` of `getMe` as JSON (see [Bots](#bots))      |
| `WEBHOOK_URL`    | `.prod.vars`, `.dev.vars` (only for setup) | URL Telegram sends updates to                                            |

- `.prod.vars`: the production bot. The Worker URL as `WEBHOOK_URL`. Copy from
  `.prod.vars.example`.
- `.dev.vars`: the test bot, for `npm run dev`. The tunnel URL as `WEBHOOK_URL`. Copy from
  `.dev.vars.example`.

Both files are gitignored.

## Deployment

Fill in `.prod.vars` with the production bot's token, webhook secret and info; `WEBHOOK_URL` can
stay a placeholder for the first deployment. Then:

```sh
npm install
npx wrangler login
npm run deploy
```

`npm run deploy` uploads the values from `.prod.vars` as Worker secrets and prints the Worker's
URL. Put it into `WEBHOOK_URL` in `.prod.vars`, then run once:

```sh
npm run setup:prod
```

This sets the webhook, the command menu and the bot's descriptions. Run it again only when one
of them changes (e.g. a new `WEBHOOK_SECRET` or a changed description).

## Development

| Task                   | Command                                                 |
| ---------------------- | ------------------------------------------------------- |
| Run locally            | `npm run dev`                                           |
| Type check             | `npm run typecheck`                                     |
| Regenerate `Env` types | `npm run types`                                         |
| Lint (fix)             | `npm run lint` (`npm run lint:fix`)                     |
| Format (check)         | `npm run format` (`npm run format:check`)               |
| Tests (with coverage)  | `npm test` (`npm run test:coverage`)                    |
| Mutation testing       | `npm run test:mutation` (report in `reports/mutation/`) |

`npm run dev` serves the Worker locally with the values from `.dev.vars`. To try it with
Telegram, see [Local testing](#local-testing); tests don't need Telegram at all.

Run `npm run types` after changing `wrangler.jsonc`; it regenerates `worker-configuration.d.ts`.

Design decisions are in [docs/adr/](docs/adr/).

## Local testing

Telegram needs a public https URL to send updates to. A
[quick tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) with
`cloudflared` ([downloads](https://developers.cloudflare.com/tunnel/downloads/)) provides one
without an account.

1. Start the Worker locally (it listens on `http://localhost:8787`):

   ```sh
   npm run dev
   ```

2. In a second terminal, start the tunnel. It prints a temporary
   `https://….trycloudflare.com` URL:

   ```sh
   cloudflared tunnel --url http://localhost:8787
   ```

3. Put that URL into `WEBHOOK_URL` in `.dev.vars` and run `npm run setup`. The quick tunnel's URL
   changes on every start, so repeat this step each time.
4. Write to the test bot in Telegram. Changes to the code are reloaded by `npm run dev`.
