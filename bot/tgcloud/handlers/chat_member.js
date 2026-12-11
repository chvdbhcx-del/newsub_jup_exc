// Новый подписчик канала -> уведомление в группу.
import { api, BotApiError } from 'sdk';
import { isOurChannel, userLabel, channelLabel, hhmm, getPhone, getNotifyChat } from '../lib/util.js';

function isMember(m) {
  if (['member', 'administrator', 'creator'].includes(m.status)) return true;
  return m.status === 'restricted' && m.is_member === true;
}

export default async function (upd, ctx) {
  if (upd.chat.type !== 'channel' || !(await isOurChannel(upd.chat))) return;
  if (isMember(upd.old_chat_member) || !isMember(upd.new_chat_member)) return;
  const user = upd.new_chat_member.user;
  if (user.is_bot) return;

  const notifyChat = await getNotifyChat();
  if (!notifyChat) {
    console.warn('Группа для уведомлений не привязана (/bind)');
    return;
  }
  const phone = (await getPhone(user.id)) || 'номер скрыт';
  const text = `${userLabel(user)} ${phone} / в ${hhmm(upd.date)} / канал ${channelLabel(upd.chat)}`;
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
