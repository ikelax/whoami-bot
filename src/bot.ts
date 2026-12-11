// The web build of grammY uses the global `fetch`, which Workers provide.
import { Bot, Keyboard, type BotConfig, type Context } from "grammy/web";

/** Reply to `/start`. */
export const START_MESSAGE =
  "Hi! Send me any message and I'll reply with your Telegram ID.\n\n" +
  "Use the buttons below to get the ID of a user, group or channel. /help shows more.";

/** Reply to `/help`. */
export const HELP_MESSAGE =
  "How to use me:\n" +
  "• Send any message: I reply with your own ID.\n" +
  "• Choose user, Choose group or Choose channel: pick one and I reply with its ID.";

/** IDs of the picker buttons; Telegram sends them back with the chosen user or chat. */
export const REQUEST_ID = { user: 1, group: 2, channel: 3 } as const;

/**
 * Keyboard sent with every reply (SPEC.md, "Private chat"). Telegram opens its own picker and
 * sends the chosen ID back as `users_shared` or `chat_shared`. Groups and channels need separate
 * buttons because a request is for one or the other.
 */
export const KEYBOARD = new Keyboard()
  .requestUsers("Choose user", REQUEST_ID.user, { max_quantity: 1 })
  .requestChat("Choose group", REQUEST_ID.group, { chat_is_channel: false })
  .requestChat("Choose channel", REQUEST_ID.channel, { chat_is_channel: true })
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
      // Stryker disable next-line StringLiteral: max_quantity is 1, so there is only ever one ID to join.
      ctx.msg.users_shared.users.map((user) => user.user_id).join("\n"),
    ),
  );
  handlers.on("msg:chat_shared", (ctx) =>
    reply(ctx, String(ctx.msg.chat_shared.chat_id)),
  );
  handlers.on("message", (ctx) => reply(ctx, String(ctx.from.id)));
  return bot;
}
