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
    // API calls time out before grammY's webhook does (after 10 s), so the error boundary
    // handles the error and Telegram does not resend the update (SPEC.md, "Errors").
    handleUpdate ??= webhookCallback(
      createBot(env.BOT_TOKEN, { client: { timeoutSeconds: 5 } }),
      "cloudflare-mod",
      { secretToken: env.WEBHOOK_SECRET },
    );
    return handleUpdate(request);
  },
};
