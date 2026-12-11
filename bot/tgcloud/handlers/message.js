// Команды в группе: /bind — привязать группу для уведомлений, /chatid — показать ID чата.
import { api, BotApiError } from 'sdk';
import { ADMINS } from '../lib/config.js';
import { setNotifyChat, getChannel } from '../lib/util.js';

const cmd = (text) => (text || '').split(/\s+/)[0].split('@')[0].toLowerCase();

async function reply(message, text) {
  await api.sendMessage({ chat_id: message.chat.id, text });
}

export default async function (message, ctx) {
  const c = cmd(message.text);

  if (c === '/chatid') {
    await reply(message, `ID этого чата: ${message.chat.id}`);
    return;
  }

  if (message.chat.type !== 'private' && c === '/bind') {
    const CHANNEL = await getChannel();
    // Привязать группу может админ из списка ADMINS или админ канала.
    let ok = ADMINS.includes(message.from.id);
    if (!ok) try {
      const m = await api.getChatMember({ chat_id: '@' + CHANNEL, user_id: message.from.id });
      ok = m.status === 'creator' || m.status === 'administrator';
    } catch (e) {
      if (!(e instanceof BotApiError)) throw e;
    }
    if (!ok) {
      await reply(message, `Привязать группу может только админ канала @${CHANNEL}.`);
      return;
    }
    await setNotifyChat(message.chat.id);
    await reply(message, `Готово. Сюда будут приходить новые подписчики канала @${CHANNEL}.`);
  }
}
