// Диагностика: права бота в канале и состояние вебхука.
import { api, BotApiError } from 'sdk';
import { getChannel, getNotifyChat } from '../lib/util.js';

export default async function (input, ctx) {
  const me = await api.getMe();
  const channel = await getChannel();
  console.log('bot', me.username, 'channel', channel, 'notify_chat', await getNotifyChat());
  try {
    const m = await api.getChatMember({ chat_id: '@' + channel, user_id: me.id });
    console.log('bot status in channel:', JSON.stringify(m));
  } catch (e) {
    console.log('getChatMember failed:', e instanceof BotApiError ? e.description : String(e));
  }
  const wh = await api.getWebhookInfo();
  console.log('webhook:', JSON.stringify({ ...wh, url: wh.url ? 'set' : '' }));
}
