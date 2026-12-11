// Команды в группе: /bind — привязать группу для уведомлений, /chatid — показать ID чата.
import { api, BotApiError } from 'sdk';
import { ADMINS } from '../lib/config.js';
import { setNotifyChat, getChannel, kyivDay, addDays } from '../lib/util.js';
import { summaryText, periodText, parseDay } from '../lib/stats.js';

const cmd = (text) => (text || '').split(/\s+/)[0].split('@')[0].toLowerCase();

async function reply(message, text) {
  await api.sendMessage({ chat_id: message.chat.id, text });
}

// HTML-ответ, длинный текст режется по строкам на куски < 4000 символов.
async function replyLong(message, text) {
  let chunk = '';
  const flush = async () => {
    if (!chunk) return;
    await api.sendMessage({ chat_id: message.chat.id, text: chunk, parse_mode: 'HTML',
                            link_preview_options: { is_disabled: true } });
    chunk = '';
  };
  for (const ln of text.split('\n')) {
    if (chunk.length + ln.length + 1 > 3900) await flush();
    chunk += (chunk ? '\n' : '') + ln;
  }
  await flush();
}

export default async function (message, ctx) {
  const c = cmd(message.text);

  if (c === '/chatid') {
    await reply(message, `ID этого чата: ${message.chat.id}`);
    return;
  }

  if (c === '/stats' || c === '/days') {
    if (!ADMINS.includes(message.from?.id)) {
      if (message.chat.type === 'private') await reply(message, 'Статистика доступна только админам.');
      return;
    }
    const channel = await getChannel();
    const today = kyivDay(message.date);
    const args = (message.text || '').trim().split(/\s+/).slice(1);
    let text;
    if (c === '/days') {
      const n = Math.min(Math.max(parseInt(args[0], 10) || 7, 1), 92);
      text = await periodText(channel, addDays(today, -(n - 1)), today);
    } else if (args.length) {
      const from = parseDay(args[0], today);
      const to = args[1] ? parseDay(args[1], today) : today;
      if (!from || !to) {
        await reply(message, 'Формат: /stats 01.12 10.12 (или /stats 01.12 — до сегодня)');
        return;
      }
      text = await periodText(channel, from, to);
    } else {
      text = await summaryText(channel, message.date);
    }
    await replyLong(message, text);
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
