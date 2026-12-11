import { api, kv } from 'sdk';
import { CHANNEL_BY_BOT, TIME_ZONE } from './config.js';

// Канал этого бота по его username.
export async function getChannel() {
  let me = await kv.get('me');
  if (!me) {
    const r = await api.getMe();
    me = { username: r.username };
    await kv.set('me', me);
  }
  const ch = CHANNEL_BY_BOT[(me.username || '').toLowerCase()];
  if (!ch) throw new Error(`Бот @${me.username} не указан в CHANNEL_BY_BOT (lib/config.js)`);
  return ch;
}

export async function isOurChannel(chat) {
  return (chat.username || '').toLowerCase() === (await getChannel()).toLowerCase();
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

const p2 = (n) => String(n).padStart(2, '0');

// Части даты/времени по Киеву для unix-секунд.
function localParts(unix) {
  const date = new Date(unix * 1000);
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(date).map((x) => [x.type, x.value]));
    if (!parts.year) throw new Error('no Intl');
    return { y: parts.year, m: parts.month, d: parts.day, hh: parts.hour === '24' ? '00' : parts.hour, mm: parts.minute };
  } catch {
    // Запасной вариант без Intl: Киев UTC+2, летом UTC+3.
    const y = date.getUTCFullYear();
    const summer = date.getTime() >= lastSundayUtc(y, 2) && date.getTime() < lastSundayUtc(y, 9);
    const l = new Date(date.getTime() + (summer ? 3 : 2) * 3600e3);
    return { y: String(l.getUTCFullYear()), m: p2(l.getUTCMonth() + 1), d: p2(l.getUTCDate()),
             hh: p2(l.getUTCHours()), mm: p2(l.getUTCMinutes()) };
  }
}

// unix-секунды -> "ЧЧ:ММ" по Киеву
export function hhmm(unix) {
  const p = localParts(unix);
  return `${p.hh}:${p.mm}`;
}

// unix-секунды -> "YYYY-MM-DD" по Киеву
export function kyivDay(unix) {
  const p = localParts(unix);
  return `${p.y}-${p.m}-${p.d}`;
}

// Сдвиг дня "YYYY-MM-DD" на n дней.
export function addDays(day, n) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const getNotifyChat = () => kv.get('notify_chat');
export const setNotifyChat = (chatId) => kv.set('notify_chat', chatId);
