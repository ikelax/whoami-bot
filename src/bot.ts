// The web build of grammY uses the global `fetch`, which Workers provide.
import {
  Bot,
  Keyboard,
  type Api,
  type BotConfig,
  type Context,
} from "grammy/web";
import type { BotCommand } from "grammy/types";

/** Reply to `/start`. */
export const START_MESSAGE =
  "Hi! Send me any message and I'll reply with your Telegram ID.\n\n" +
  "Use the buttons below to get the ID of a user, group or channel. /help shows more.";

/** Reply to `/help`. */
export const HELP_MESSAGE =
  "How to use me:\n" +
  "• Send any message: I reply with your own ID.\n" +
  "• Choose user, Choose group or Choose channel: pick one and I reply with its ID.";

/** Description shown in an empty chat with the bot (SPEC.md, "Setup"). */
export const DESCRIPTION =
  "I tell you your Telegram ID and the IDs of users, groups and channels you pick.";

/** Short description shown on the bot's profile (SPEC.md, "Setup"). */
export const SHORT_DESCRIPTION =
  "Shows the Telegram IDs of users, groups and channels.";

/** Command menu of private chats. */
export const COMMANDS: BotCommand[] = [
  { command: "start", description: "Start the bot" },
  { command: "help", description: "Show usage help" },
];

/**
 * Keyboard sent with every reply (SPEC.md, "Private chat"). Telegram opens its own picker and
 * sends the chosen ID back as `users_shared` or `chat_shared`. Groups and channels need separate
 * buttons because a request is for one or the other.
 */
export const KEYBOARD = new Keyboard()
  .requestUsers("Choose user", 1, { max_quantity: 1 })
  .requestChat("Choose group", 2, { chat_is_channel: false })
  .requestChat("Choose channel", 3, { chat_is_channel: true })
  .resized();

/**
 * Builds the bot (SPEC.md). It only handles messages in private chats. Tests pass a fixed
 * `botInfo` in `botConfig`.
 */
export function createBot(token: string, botConfig?: BotConfig<Context>): Bot {
  const bot = new Bot(token, botConfig);

  // With webhooks `bot.catch` does not apply; without this boundary the error would reach
  // the Worker and Telegram would resend the update.
  const handlers = bot
    .errorBoundary(({ error, ctx }) => {
      console.error("could not handle update", ctx.update.update_id, error);
    })
    .chatType("private");

  const reply = (ctx: Context, text: string) =>
    ctx.reply(text, { reply_markup: KEYBOARD });

  handlers.command("start", (ctx) => reply(ctx, START_MESSAGE));
  handlers.command("help", (ctx) => reply(ctx, HELP_MESSAGE));
  handlers.on("msg:users_shared", (ctx) =>
    reply(
      ctx,
      ctx.msg.users_shared.users.map((user) => user.user_id).join("\n"),
    ),
  );
  handlers.on("msg:chat_shared", (ctx) =>
    reply(ctx, String(ctx.msg.chat_shared.chat_id)),
  );
  handlers.on("message", (ctx) => reply(ctx, String(ctx.from.id)));
  return bot;
}

/**
 * Sets the webhook, the command menu and the descriptions (SPEC.md, "Setup"). Only messages
 * are requested, since the bot handles nothing else.
 */
export async function setUpTelegram(
  api: Api,
  config: { webhookUrl: string; webhookSecret: string },
): Promise<void> {
  await api.setWebhook(config.webhookUrl, {
    secret_token: config.webhookSecret,
    allowed_updates: ["message"],
  });
  await api.setMyCommands(COMMANDS, { scope: { type: "all_private_chats" } });
  await api.setMyDescription(DESCRIPTION);
  await api.setMyShortDescription(SHORT_DESCRIPTION);
}
