import type { Api, Transformer } from "grammy/web";
import type { BotFullInfo, Message, Update } from "grammy/types";

/** Fixed bot identity, so tests never call `getMe`. */
export const BOT_INFO: BotFullInfo = {
  id: 42,
  is_bot: true,
  first_name: "whoami",
  username: "whoami_test_bot",
  can_join_groups: true,
  can_read_all_group_messages: false,
  supports_guest_queries: false,
  supports_inline_queries: false,
  needs_inline_query_location: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
  has_topic_sidebar: false,
  can_manage_bots: false,
  supports_join_request_queries: false,
};

/** An outgoing Bot API call. */
export interface ApiCall {
  method: string;
  payload: unknown;
}

/**
 * Records every outgoing call of `api` instead of sending it and answers with `true`, which
 * is enough for the methods the bot uses.
 */
export function recordCalls(api: Api): ApiCall[] {
  const calls: ApiCall[] = [];
  const record: Transformer = (_prev, method, payload) => {
    calls.push({ method, payload });
    return Promise.resolve({ ok: true as const, result: true as never });
  };
  api.config.use(record);
  return calls;
}

/** The user who sends the test messages; in a private chat the chat has the same ID. */
export const USER_ID = 1001;

/** An update with a private-chat message from {@link USER_ID}. */
export function privateMessage(fields: Partial<Message>): Update {
  return {
    update_id: 1,
    message: {
      message_id: 1,
      date: 0,
      chat: { id: USER_ID, type: "private", first_name: "Alice" },
      from: { id: USER_ID, is_bot: false, first_name: "Alice" },
      ...fields,
    } as NonNullable<Update["message"]>,
  };
}

/** A text message with a bot command entity covering `text`. */
export function command(text: string): Partial<Message> {
  return {
    text,
    entities: [{ type: "bot_command", offset: 0, length: text.length }],
  };
}
