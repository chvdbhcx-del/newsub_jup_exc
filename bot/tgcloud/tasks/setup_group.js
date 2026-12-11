// Разовая настройка: находит группу для уведомлений по ID и привязывает её.
import { api, BotApiError } from 'sdk';
import { setNotifyChat, getChannel } from '../lib/util.js';

export default async function (input, ctx) {
  const CHANNEL = await getChannel();
  console.log('bot channel:', CHANNEL);
  const raw = String(input.id).replace(/^-?(100)?/, '');
  const candidates = [...new Set([String(input.id), `-100${raw}`, `-${raw}`])];
  for (const id of candidates) {
    try {
      const chat = await api.getChat({ chat_id: id });
      console.log('found', id, chat.type, chat.title);
      if (chat.type === 'group' || chat.type === 'supergroup') {
        await setNotifyChat(chat.id);
        await api.sendMessage({ chat_id: chat.id,
          text: `✅ Бот подключён. Сюда будут приходить новые подписчики канала @${CHANNEL}.` });
        console.log('BOUND', chat.id);
        return;
      }
    } catch (e) {
      if (!(e instanceof BotApiError)) throw e;
      console.log('no', id, e.description);
    }
  }
  console.log('NOT_FOUND');
}
