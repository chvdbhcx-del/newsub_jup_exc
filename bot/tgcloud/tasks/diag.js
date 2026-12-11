// Диагностика: права бота в канале (вебхук смотрите через `tgcloud webhook`).
import { api, BotApiError } from 'sdk';
import { getChannel, getNotifyChat, kyivDay, addDays } from '../lib/util.js';
import { summaryText, periodText } from '../lib/stats.js';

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
  const now = Math.floor(Date.now() / 1000);
  console.log(await summaryText(channel, now));
  console.log(await periodText(channel, addDays(kyivDay(now), -2), kyivDay(now)));
}
