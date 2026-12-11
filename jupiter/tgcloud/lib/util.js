import { kv } from 'sdk';
import { CHANNEL, TIME_ZONE } from './config.js';

export const CONTACT_KB = {
  keyboard: [[{ text: '📱 Поделиться номером', request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

export function isOurChannel(chat) {
  return (chat.username || '').toLowerCase() === CHANNEL.toLowerCase();
}

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function userLabel(user) {
  if (user.username) return '@' + user.username;
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || 'без имени';
  return `<a href="tg://user?id=${user.id}">${esc(name)}</a>`;
}

export function channelLabel(chat) {
  return chat.username ? '@' + chat.username : esc(chat.title || String(chat.id));
}

// Последнее воскресенье месяца (UTC), 01:00 UTC — правило перехода на летнее время в ЕС/Украине.
function lastSundayUtc(year, month) {
  const d = new Date(Date.UTC(year, month + 1, 0, 1));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.getTime();
}

// unix-секунды -> "ЧЧ:ММ" по Киеву
export function hhmm(unix) {
  const date = new Date(unix * 1000);
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(date);
  } catch {
    // Запасной вариант без Intl: Киев UTC+2, летом UTC+3.
    const y = date.getUTCFullYear();
    const summer = date.getTime() >= lastSundayUtc(y, 2) && date.getTime() < lastSundayUtc(y, 9);
    const local = new Date(date.getTime() + (summer ? 3 : 2) * 3600e3);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(local.getUTCHours())}:${p(local.getUTCMinutes())}`;
  }
}

export const getPhone = (userId) => kv.get(`phone:${userId}`);
export const savePhone = (userId, phone) => kv.set(`phone:${userId}`, phone);
export const getNotifyChat = () => kv.get('notify_chat');
export const setNotifyChat = (chatId) => kv.set('notify_chat', chatId);

export async function addPending(userId, chatId) {
  for (;;) {
    const cur = await kv.get(`pending:${userId}`);
    const next = [...new Set([...(cur || []), chatId])];
    if ((await kv.compareAndSwap(`pending:${userId}`, cur, next, { ttl: 7 * 86400 })).ok) return;
  }
}

export async function popPending(userId) {
  const cur = await kv.get(`pending:${userId}`, { consistent: true });
  if (cur) await kv.delete(`pending:${userId}`);
  return cur || [];
}
