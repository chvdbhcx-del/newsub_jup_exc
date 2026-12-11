// Заявка на вступление по ссылке с одобрением: просим номер, потом пускаем.
import { api, BotApiError } from 'sdk';
import { isOurChannel, channelLabel, getPhone, addPending, CONTACT_KB } from '../lib/util.js';

export default async function (req, ctx) {
  if (!(await isOurChannel(req.chat))) return;
  const user = req.from;

  if (await getPhone(user.id)) {           // номер уже знаем — пускаем сразу
    await api.approveChatJoinRequest({ chat_id: req.chat.id, user_id: user.id });
    return;
  }
  await addPending(user.id, req.chat.id);
  try {
    await api.sendMessage({
      chat_id: req.user_chat_id,
      text: `Здравствуйте! Чтобы вступить в канал ${channelLabel(req.chat)}, ` +
            'нажмите кнопку ниже и поделитесь номером телефона.',
      parse_mode: 'HTML',
      reply_markup: CONTACT_KB,
    });
  } catch (e) {
    if (e instanceof BotApiError) console.warn('Не смог написать', user.id, e.description);
    else throw e;
  }
}
