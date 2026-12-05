# 0003: Get other IDs via picker buttons

## Context

Besides their own ID, users want the IDs of other users, groups and channels. Options were:
a `/id` command in groups (as a reply for a user's ID), forwarded messages, or Telegram's
picker buttons in the private chat.

## Decision

Every reply in the private chat carries a reply keyboard with `KeyboardButtonRequestUsers` (one
user) and two `KeyboardButtonRequestChat` buttons, one for groups and one for channels
(`chat_is_channel` allows only one of the two per button). Telegram sends the chosen ID back as a
`users_shared` or `chat_shared` service message, and the bot replies with it.

## Consequences

- Works without adding the bot to a group or channel and regardless of privacy settings, which
  make forwarded messages unreliable.
- Users can only pick users from their own chats and contacts, and groups or channels they are a
  member of.
- The bot only handles private chats; messages in groups are ignored.
