import { webhookCallback } from "grammy/web";

import { createBot } from "./bot.ts";

type Handler = (request: Request) => Promise<Response>;

/** Created on the first request and kept for the isolate's lifetime, so `getMe` runs once. */
let handleUpdate: Handler | undefined;

/**
 * Worker entry. Passes Telegram updates to the bot; grammY rejects requests without the
 * matching secret token header with 401.
 */
export default {
  fetch(request: Request, env: Env): Promise<Response> {
    handleUpdate ??= webhookCallback(
      createBot(env.BOT_TOKEN),
      "cloudflare-mod",
      {
        secretToken: env.WEBHOOK_SECRET,
      },
    );
    return handleUpdate(request);
  },
};
