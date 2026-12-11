// Новый подписчик канала -> уведомление в группу.
import { api, BotApiError } from 'sdk';
import { isOurChannel, userLabel, channelLabel, hhmm, getNotifyChat } from '../lib/util.js';
import { recordEvent } from '../lib/stats.js';

function isMember(m) {
  if (['member', 'administrator', 'creator'].includes(m.status)) return true;
  return m.status === 'restricted' && m.is_member === true;
}

export default async function (upd, ctx) {
  if (upd.chat.type !== 'channel' || !(await isOurChannel(upd.chat))) return;
  const was = isMember(upd.old_chat_member), now = isMember(upd.new_chat_member);
  if (was === now) return;
  const user = upd.new_chat_member.user;
  if (user.is_bot) return;

  try {
    await recordEvent(now ? 'join' : 'leave', user, upd.date);
  } catch (e) {
    console.error('Не смог записать в статистику:', e);
  }
  if (!now) return;   // об отписках не уведомляем, только считаем

  const notifyChat = await getNotifyChat();
  if (!notifyChat) {
    console.warn('Группа для уведомлений не привязана (/bind)');
    return;
  }
  const text = `${userLabel(user)} / в ${hhmm(upd.date)} / канал ${channelLabel(upd.chat)}`;
  try {
    await api.sendMessage({
      chat_id: notifyChat, text, parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
    });
  } catch (e) {
    if (e instanceof BotApiError) console.error('Не смог отправить уведомление:', e.description);
    else throw e;
  }
}
