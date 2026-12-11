import { table, integer, text, index } from 'sdk/db';

// Подписки и отписки канала — для статистики.
export const events = table('events', {
  id:       integer('id').primaryKey({ autoIncrement: true }),
  ts:       integer('ts').notNull(),          // unix-секунды
  day:      text('day').notNull(),            // YYYY-MM-DD по Киеву
  kind:     text('kind').notNull(),           // 'join' | 'leave'
  userId:   integer('user_id').notNull(),
  username: text('username'),
  name:     text('name'),                     // имя и фамилия
}, (t) => ({
  dayIdx: index('idx_events_day').on(t.day),
}));
