// Личка: приём номера и /start. Группа: /bind и /chatid.
import { api, BotApiError } from 'sdk';
import { ADMINS } from '../lib/config.js';
import { CONTACT_KB, savePhone, popPending, setNotifyChat, getChannel } from '../lib/util.js';

const cmd = (text) => (text || '').split(/\s+/)[0].split('@')[0].toLowerCase();

async function reply(message, text, extra = {}) {
  await api.sendMessage({ chat_id: message.chat.id, text, ...extra });
}

export default async function (message, ctx) {
  const private_ = message.chat.type === 'private';
  const c = cmd(message.text);

  if (private_ && message.contact) {
    const { contact } = message;
    if (contact.user_id !== message.from.id) {
      await reply(message, 'Пожалуйста, отправьте свой номер кнопкой ниже.', { reply_markup: CONTACT_KB });
      return;
    }
    const phone = contact.phone_number.startsWith('+') ? contact.phone_number : '+' + contact.phone_number;
    await savePhone(message.from.id, phone);

    let approved = 0;
    for (const chatId of await popPending(message.from.id)) {
      try {
        await api.approveChatJoinRequest({ chat_id: chatId, user_id: message.from.id });
        approved++;
      } catch (e) {
        if (e instanceof BotApiError) console.warn('approve failed', chatId, e.description);
        else throw e;
      }
    }
    await reply(message, approved ? 'Спасибо! Заявка одобрена, добро пожаловать 🙌' : 'Спасибо, номер сохранён.',
      { reply_markup: { remove_keyboard: true } });
    return;
  }

  if (private_ && c === '/start') {
    await reply(message, 'Нажмите кнопку ниже, чтобы поделиться номером.', { reply_markup: CONTACT_KB });
    return;
  }

  if (c === '/chatid') {
    await reply(message, `ID этого чата: ${message.chat.id}`);
    return;
  }

  if (!private_ && c === '/bind') {
    const CHANNEL = await getChannel();
    // Привязать группу может только админ канала.
    let ok = ADMINS.includes(message.from.id);
    if (!ok) try {
      const m = await api.getChatMember({ chat_id: '@' + CHANNEL, user_id: message.from.id });
      ok = m.status === 'creator' || m.status === 'administrator';
    } catch (e) {
      if (!(e instanceof BotApiError)) throw e;
      await reply(message, `Не могу проверить права: добавьте меня админом в канал @${CHANNEL}.`);
      return;
    }
    if (!ok) {
      await reply(message, `Привязать группу может только админ канала @${CHANNEL}. ` +
        'Если вы пишете анонимно от имени группы, отключите анонимность.');
      return;
    }
    await setNotifyChat(message.chat.id);
    await reply(message, `Готово. Сюда будут приходить новые подписчики канала @${CHANNEL}.`);
  }
}
