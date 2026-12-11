// Статистика подписок/отписок.
import { db, sql } from 'sdk/db';
import { events } from '../schema.js';
import { kyivDay, addDays } from './util.js';

export async function recordEvent(kind, user, ts) {
  await db.insert(events).values({
    ts, day: kyivDay(ts), kind, userId: user.id, username: user.username || null,
  }).run();
}

// { 'YYYY-MM-DD': { join, leave } } за [from, to] включительно
export async function perDay(from, to) {
  const rows = await db.all(sql`
    SELECT day,
           sum(CASE WHEN kind = 'join'  THEN 1 ELSE 0 END) AS j,
           sum(CASE WHEN kind = 'leave' THEN 1 ELSE 0 END) AS l
    FROM events WHERE day >= ${from} AND day <= ${to}
    GROUP BY day`);
  const map = {};
  for (const r of rows) map[r.day] = { join: Number(r.j) || 0, leave: Number(r.l) || 0 };
  return map;
}

export async function total(from, to) {
  const m = await perDay(from, to);
  let join = 0, leave = 0;
  for (const v of Object.values(m)) { join += v.join; leave += v.leave; }
  return { join, leave };
}

export async function firstDay() {
  const r = await db.get(sql`SELECT min(day) AS d FROM events`);
  return r?.d || null;
}

const fmtDay = (day) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
const sign = (n) => (n > 0 ? `+${n}` : String(n));
export const line = ({ join, leave }) => `+${join} / −${leave} (итого ${sign(join - leave)})`;

// "10.12", "10.12.2026", "2026-12-10" -> "YYYY-MM-DD"
export function parseDay(s, today) {
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return s;
  m = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?$/.exec(s);
  if (!m) return null;
  let y = m[3] ? Number(m[3]) : Number(today.slice(0, 4));
  if (y < 100) y += 2000;
  const day = `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
  const check = new Date(day + 'T12:00:00Z');
  if (isNaN(check) || check.toISOString().slice(0, 10) !== day) return null;
  return day;
}

export async function summaryText(channel, now) {
  const today = kyivDay(now);
  const since = await firstDay();
  const [t, y, w, mo, all] = await Promise.all([
    total(today, today),
    total(addDays(today, -1), addDays(today, -1)),
    total(addDays(today, -6), today),
    total(addDays(today, -29), today),
    total('0000-00-00', '9999-99-99'),
  ]);
  return [
    `📊 Статистика @${channel}`,
    `Сегодня: ${line(t)}`,
    `Вчера: ${line(y)}`,
    `7 дней: ${line(w)}`,
    `30 дней: ${line(mo)}`,
    `Всего${since ? ` с ${fmtDay(since)}` : ''}: ${line(all)}`,
    '',
    'Подписались / отписались. По дням: /days 14, за период: /stats 01.12 10.12',
  ].join('\n');
}

export async function periodText(channel, from, to) {
  if (from > to) [from, to] = [to, from];
  const days = [];
  for (let d = from; d <= to && days.length < 92; d = addDays(d, 1)) days.push(d);
  const map = await perDay(from, days[days.length - 1]);
  let join = 0, leave = 0;
  const lines = days.map((d) => {
    const v = map[d] || { join: 0, leave: 0 };
    join += v.join; leave += v.leave;
    return `${fmtDay(d)}: ${line(v)}`;
  });
  return [
    `📊 @${channel}, ${fmtDay(from)} – ${fmtDay(days[days.length - 1])}`,
    `За период: ${line({ join, leave })}`,
    '',
    ...lines,
  ].join('\n');
}
