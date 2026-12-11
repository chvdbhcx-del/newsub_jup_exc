# Уведомления о новых подписчиках каналов

Два бота на **Telegram Serverless** (код работает на серверах Telegram, свой сервер не нужен):

| Бот | Канал |
|---|---|
| @CarsExcellentHolding_Ltd_upd_bot | @CarsExcellentHolding_Ltd |
| @jupiter_auto_upd_bot | @jupiter_auto |

Код один (папка `bot/`) и деплоится в оба бота. Каждый бот сам определяет свой канал по своему username
(`bot/tgcloud/lib/config.js`, `CHANNEL_BY_BOT`), поэтому от того, какой токен в каком секрете, ничего не зависит.

Уведомление в группу: `@marina / в 12:46 / канал @jupiter_auto` (время по Киеву).

## Как работает
Бот-админ канала получает от Telegram событие о каждом новом подписчике и пишет в группу:
`@username / в 12:46 / канал @...` (у кого нет username — имя со ссылкой на профиль).
Номер телефона Telegram ботам не отдаёт, поэтому в уведомлении его нет. Подписчик с ботом никак не взаимодействует.

## Что должно быть настроено в Telegram
1. Каждый бот — **админ своего канала** (права можно дать минимальные).
2. Оба бота добавлены в **группу для уведомлений**.
3. Группа привязана: админ пишет в группе `/bind` (или запустите workflow вручную с `group_id`, см. ниже). `/chatid` покажет ID группы.

## Деплой
Каждый push в `main` деплоит оба бота через GitHub Actions (`.github/workflows/deploy.yml`).
Нужны секреты репозитория (Settings → Secrets and variables → Actions):
* `TGCLOUD_TOKEN_CARS` и `TGCLOUD_TOKEN_JUPITER` — токены `app…:…` двух ботов (из BotFather → Serverless).

Привязать группу из GitHub: Actions → Deploy bots → Run workflow → `group_id`.

## Настройки
`bot/tgcloud/lib/config.js`: какой бот какой канал обслуживает, часовой пояс, ID админов, которые могут выполнять `/bind`.

Локально: `cd bot && npm install && TGCLOUD_TOKEN=app…:… npx tgcloud push`.
