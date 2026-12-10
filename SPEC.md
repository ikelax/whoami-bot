# SPEC.md

Behaviour of the bot. This file is the source of truth for what the bot does.

## Commands

| Command  | Effect          |
| -------- | --------------- |
| `/start` | Start the bot   |
| `/help`  | Show usage help |

The commands are registered with Telegram (`setMyCommands`) for private chats, so they appear in
the command menu. This happens in the setup step (see [Setup](#setup)), not on every request.

## Private chat

- Every reply of the bot carries a reply keyboard with three buttons:
  - **Choose user** (`KeyboardButtonRequestUsers`, one user)
  - **Choose group** (`KeyboardButtonRequestChat`, `chat_is_channel: false`)
  - **Choose channel** (`KeyboardButtonRequestChat`, `chat_is_channel: true`)
- When the user picks a user, the bot replies with that user's ID (from `users_shared`).
- When the user picks a group or channel, the bot replies with its ID (from `chat_shared`).
- Any other message (text, photo, sticker, a command other than `/start` and `/help`, …): the
  bot replies with the user's own Telegram ID (`from.id`). Unknown commands are not ignored:
  users often type `/id` or `/whoami` and should get an answer instead of silence, and the bot
  has no other commands they could mean.

## Ignored input

- Updates that are not messages in a private chat: the bot does nothing.

## Errors

- If handling an update fails, the error is logged and the bot does not reply. The update is
  not retried.

## Setup

- The bot runs on Cloudflare Workers and receives updates via a webhook.
- Requests without the correct secret token (`X-Telegram-Bot-Api-Secret-Token`) are rejected
  with `401`. Exception: if the bot cannot be initialized on a cold start (`getMe` fails), such a
  request fails with an error instead. It is not handled in either case.
- After deploying, a setup script runs once and sets:
  - the webhook (`setWebhook`),
  - the commands (`setMyCommands`),
  - the description shown in an empty chat (`setMyDescription`),
  - the short description shown on the bot's profile (`setMyShortDescription`).
